/**
 * AUTOCORP TaskQueue
 * Priority-based task queue with concurrency control
 */

import { Task, TaskPriority, TaskPayload, AgentType, PRIORITY_WEIGHTS, TaskStatus } from "./types";
import { eventBus, createEvent } from "./EventBus";

interface QueueConfig {
    maxSize: number;
    maxConcurrent: number;
    defaultTimeout: number;
    onTaskReady?: (task: Task) => void;
}

const DEFAULT_CONFIG: QueueConfig = {
    maxSize: 1000,
    maxConcurrent: 10,
    defaultTimeout: 120000, // 2 minutes
};

/**
 * TaskQueue - Priority queue with FIFO within priority levels
 */
class TaskQueue {
    private queue: Task[] = [];
    private running: Map<string, Task> = new Map();
    private completed: Map<string, Task> = new Map();
    private config: QueueConfig;
    private taskCounter = 0;

    constructor(config: Partial<QueueConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Add a task to the queue
     */
    enqueue(
        agentType: AgentType,
        payload: TaskPayload,
        options: {
            priority?: TaskPriority;
            userId?: string;
            missionId?: string;
            timeout?: number;
            maxRetries?: number;
        } = {}
    ): Task {
        if (this.queue.length >= this.config.maxSize) {
            throw new Error("Task queue is full");
        }

        const task: Task = {
            id: `task-${Date.now()}-${++this.taskCounter}`,
            agentType,
            priority: options.priority || "normal",
            payload,
            status: "queued",
            createdAt: new Date(),
            retryCount: 0,
            maxRetries: options.maxRetries ?? 3,
            timeout: options.timeout ?? this.config.defaultTimeout,
            userId: options.userId,
            missionId: options.missionId,
        };

        // Insert in priority order
        const insertIndex = this.findInsertIndex(task);
        this.queue.splice(insertIndex, 0, task);

        eventBus.emit(createEvent("task:queued", {
            taskId: task.id,
            agentType: task.agentType,
            priority: task.priority,
            queuePosition: insertIndex,
        }, { taskId: task.id }));

        // Trigger processing if we have capacity
        if (this.config.onTaskReady && this.running.size < this.config.maxConcurrent) {
            this.processNext();
        }

        return task;
    }

    /**
     * Find correct insertion index based on priority
     */
    private findInsertIndex(task: Task): number {
        const taskWeight = PRIORITY_WEIGHTS[task.priority];

        for (let i = 0; i < this.queue.length; i++) {
            const existingWeight = PRIORITY_WEIGHTS[this.queue[i].priority];
            if (taskWeight > existingWeight) {
                return i;
            }
        }

        return this.queue.length;
    }

    /**
     * Dequeue the next task for processing
     */
    dequeue(): Task | null {
        if (this.queue.length === 0) return null;
        if (this.running.size >= this.config.maxConcurrent) return null;

        const task = this.queue.shift()!;
        task.status = "running";
        task.startedAt = new Date();
        this.running.set(task.id, task);

        eventBus.emit(createEvent("task:started", {
            taskId: task.id,
            agentType: task.agentType,
            queueWaitTime: Date.now() - task.createdAt.getTime(),
        }, { taskId: task.id }));

        return task;
    }

    /**
     * Mark a task as completed
     */
    complete(taskId: string, success: boolean, result?: unknown): void {
        const task = this.running.get(taskId);
        if (!task) return;

        task.status = success ? "completed" : "failed";
        task.completedAt = new Date();

        this.running.delete(taskId);
        this.completed.set(taskId, task);

        const eventType = success ? "task:completed" : "task:failed";
        eventBus.emit(createEvent(eventType, {
            taskId: task.id,
            agentType: task.agentType,
            executionTime: task.completedAt.getTime() - (task.startedAt?.getTime() || 0),
            result,
        }, { taskId: task.id }));

        // Process next task
        this.processNext();
    }

    /**
     * Retry a failed task
     */
    retry(taskId: string): boolean {
        const task = this.running.get(taskId) || this.completed.get(taskId);
        if (!task) return false;

        if (task.retryCount >= task.maxRetries) {
            return false;
        }

        task.retryCount++;
        task.status = "queued";
        task.startedAt = undefined;
        task.completedAt = undefined;
        task.assignedAgentId = undefined;

        this.running.delete(taskId);
        this.completed.delete(taskId);

        // Re-insert with same priority
        const insertIndex = this.findInsertIndex(task);
        this.queue.splice(insertIndex, 0, task);

        return true;
    }

    /**
     * Cancel a task
     */
    cancel(taskId: string): boolean {
        // Check queue
        const queueIndex = this.queue.findIndex((t) => t.id === taskId);
        if (queueIndex !== -1) {
            this.queue[queueIndex].status = "cancelled";
            this.completed.set(taskId, this.queue[queueIndex]);
            this.queue.splice(queueIndex, 1);
            return true;
        }

        // Check running
        const runningTask = this.running.get(taskId);
        if (runningTask) {
            runningTask.status = "cancelled";
            this.running.delete(taskId);
            this.completed.set(taskId, runningTask);
            return true;
        }

        return false;
    }

    /**
     * Process next available task
     */
    private processNext(): void {
        if (this.config.onTaskReady && this.running.size < this.config.maxConcurrent && this.queue.length > 0) {
            const task = this.dequeue();
            if (task) {
                this.config.onTaskReady(task);
            }
        }
    }

    /**
     * Get queue stats
     */
    getStats(): {
        queued: number;
        running: number;
        completed: number;
        capacity: number;
    } {
        return {
            queued: this.queue.length,
            running: this.running.size,
            completed: this.completed.size,
            capacity: this.config.maxConcurrent - this.running.size,
        };
    }

    /**
     * Get task by ID
     */
    getTask(taskId: string): Task | undefined {
        return (
            this.queue.find((t) => t.id === taskId) ||
            this.running.get(taskId) ||
            this.completed.get(taskId)
        );
    }

    /**
     * Get all running tasks
     */
    getRunningTasks(): Task[] {
        return Array.from(this.running.values());
    }

    /**
     * Get all queued tasks
     */
    getQueuedTasks(): Task[] {
        return [...this.queue];
    }

    /**
     * Clear completed tasks older than given age
     */
    clearOldCompleted(maxAgeMs: number): number {
        const cutoff = Date.now() - maxAgeMs;
        let cleared = 0;

        for (const [id, task] of this.completed) {
            if (task.completedAt && task.completedAt.getTime() < cutoff) {
                this.completed.delete(id);
                cleared++;
            }
        }

        return cleared;
    }
}

// Singleton instance
export const taskQueue = new TaskQueue();

// Export for custom instances
export { TaskQueue };
