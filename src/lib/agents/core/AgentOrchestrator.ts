/**
 * AUTOCORP AgentOrchestrator
 * Central controller for multi-agent execution
 */

import { Task, TaskPayload, AgentType, TaskPriority, AgentEvent, OrchestratorMetrics } from "./types";
import { taskQueue, TaskQueue } from "./TaskQueue";
import { agentRegistry, AgentRegistry } from "./AgentRegistry";
import { eventBus, createEvent } from "./EventBus";
import { AgentWorker, createExecutionContext } from "./AgentWorker";
import { withRetry } from "../patterns/reliability";

interface OrchestratorConfig {
    maxConcurrentTasks: number;
    autoStart: boolean;
    cleanupIntervalMs: number;
}

const DEFAULT_CONFIG: OrchestratorConfig = {
    maxConcurrentTasks: 10,
    autoStart: true,
    cleanupIntervalMs: 300000, // 5 minutes
};

/**
 * AgentOrchestrator - Manages all agent lifecycle and task execution
 */
class AgentOrchestrator {
    private config: OrchestratorConfig;
    private running = false;
    private activeWorkers: Map<string, AgentWorker> = new Map();
    private cleanupInterval?: NodeJS.Timeout;
    private processingQueue = false;

    constructor(config: Partial<OrchestratorConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };

        if (this.config.autoStart) {
            this.start();
        }
    }

    /**
     * Start the orchestrator
     */
    start(): void {
        if (this.running) return;
        this.running = true;

        console.log("[Orchestrator] Starting...");

        // Start cleanup interval
        this.cleanupInterval = setInterval(() => {
            this.cleanup();
        }, this.config.cleanupIntervalMs);

        // Process any queued tasks
        this.processQueue();

        // Listen for delegation events
        eventBus.subscribe("task:delegate", (event) => {
            const data = event.data as { targetAgentType: AgentType; task: string; priority?: TaskPriority; context?: Record<string, unknown> };
            console.log(`[Orchestrator] Swarm Delegation: Spawning ${data.targetAgentType} for "${data.task}"`);

            this.submit(data.targetAgentType, data.task, {
                priority: data.priority,
                context: data.context,
                missionId: event.taskId ? `sub-${event.taskId}` : undefined // Track lineage if possible
            });
        });
    }

    /**
     * Stop the orchestrator
     */
    stop(): void {
        this.running = false;

        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }

        // Abort all active workers
        for (const worker of this.activeWorkers.values()) {
            worker.abort();
        }

        console.log("[Orchestrator] Stopped");
    }

    /**
     * Submit a new task
     */
    submit(
        agentType: AgentType,
        taskDescription: string,
        options: {
            priority?: TaskPriority;
            userId?: string;
            missionId?: string;
            timeout?: number;
            context?: Record<string, unknown>;
        } = {}
    ): Task {
        const payload: TaskPayload = {
            task: taskDescription,
            context: options.context,
        };

        const task = taskQueue.enqueue(agentType, payload, {
            priority: options.priority || "normal",
            userId: options.userId,
            missionId: options.missionId,
            timeout: options.timeout,
        });

        console.log(`[Orchestrator] Task submitted: ${task.id} (${agentType})`);

        // Trigger processing
        this.processQueue();

        return task;
    }

    /**
     * Submit multiple tasks in batch
     */
    submitBatch(
        tasks: Array<{
            agentType: AgentType;
            task: string;
            priority?: TaskPriority;
            context?: Record<string, unknown>;
        }>,
        userId?: string,
        missionId?: string
    ): Task[] {
        return tasks.map((t) =>
            this.submit(t.agentType, t.task, {
                priority: t.priority,
                userId,
                missionId,
                context: t.context,
            })
        );
    }

    /**
     * Cancel a task
     */
    cancel(taskId: string): boolean {
        // Try to cancel from queue
        if (taskQueue.cancel(taskId)) {
            return true;
        }

        // Try to abort running worker
        const worker = this.activeWorkers.get(taskId);
        if (worker) {
            worker.abort();
            this.activeWorkers.delete(taskId);
            return true;
        }

        return false;
    }

    /**
     * Process the task queue
     */
    private async processQueue(): Promise<void> {
        if (!this.running || this.processingQueue) return;
        this.processingQueue = true;

        try {
            while (this.running) {
                const stats = taskQueue.getStats();

                // Check if we have capacity
                if (this.activeWorkers.size >= this.config.maxConcurrentTasks) {
                    break;
                }

                // Get next task
                const task = taskQueue.dequeue();
                if (!task) break;

                // Try to get an agent for this task
                const agent = agentRegistry.acquireAgent(task.agentType);
                if (!agent) {
                    // No agent available, put task back
                    taskQueue.retry(task.id);
                    break;
                }

                // Assign task to agent
                agentRegistry.assignTask(agent.id, task.id);
                task.assignedAgentId = agent.id;

                // Execute task in background
                this.executeTask(task, agent.id);
            }
        } finally {
            this.processingQueue = false;
        }
    }

    /**
     * Execute a task with a worker
     */
    private async executeTask(task: Task, agentId: string): Promise<void> {
        const startTime = Date.now();

        // Create execution context with event handler
        const context = createExecutionContext(task, agentId, (event) => {
            // Forward events to subscribers
            eventBus.emit(event);
        });

        // Create worker
        const worker = new AgentWorker(context);
        this.activeWorkers.set(task.id, worker);

        try {
            // Execute with retry
            const result = await withRetry(
                () => worker.execute(task),
                {
                    maxAttempts: task.maxRetries,
                    baseDelayMs: 2000,
                    maxDelayMs: 30000,
                }
            );

            const durationMs = Date.now() - startTime;

            // Mark task complete
            taskQueue.complete(task.id, result.success, result.result);

            // Release agent
            agentRegistry.releaseAgent(agentId, result.success, durationMs);

        } catch (error) {
            const durationMs = Date.now() - startTime;

            // Mark task failed
            taskQueue.complete(task.id, false, error);

            // Mark agent error
            agentRegistry.markError(agentId, error as Error);

        } finally {
            // Remove from active workers
            this.activeWorkers.delete(task.id);

            // Process more tasks
            this.processQueue();
        }
    }

    /**
     * Get task status
     */
    getTaskStatus(taskId: string): Task | undefined {
        return taskQueue.getTask(taskId);
    }

    /**
     * Get all running tasks
     */
    getRunningTasks(): Task[] {
        return taskQueue.getRunningTasks();
    }

    /**
     * Get orchestrator metrics
     */
    getMetrics(): OrchestratorMetrics {
        const queueStats = taskQueue.getStats();
        const capacity = agentRegistry.getCapacity();

        return {
            totalAgents: capacity.total,
            activeAgents: capacity.running,
            idleAgents: capacity.idle,
            queuedTasks: queueStats.queued,
            runningTasks: queueStats.running,
            completedTasks: queueStats.completed,
            failedTasks: 0, // TODO: track this
            averageQueueTime: 0, // TODO: calculate
            averageExecutionTime: 0, // TODO: calculate
        };
    }

    /**
     * Cleanup old completed tasks and idle agents
     */
    private cleanup(): void {
        // Clear old completed tasks (older than 1 hour)
        const clearedTasks = taskQueue.clearOldCompleted(3600000);

        // Clear excess idle agents
        const clearedAgents = agentRegistry.clearIdleAgents();

        if (clearedTasks > 0 || clearedAgents > 0) {
            console.log(`[Orchestrator] Cleanup: ${clearedTasks} tasks, ${clearedAgents} agents`);
        }
    }

    /**
     * Subscribe to events
     */
    on(eventType: AgentEvent["type"] | "*", handler: (event: AgentEvent) => void): () => void {
        return eventBus.subscribe(eventType, handler);
    }

    /**
     * Is the orchestrator running?
     */
    isRunning(): boolean {
        return this.running;
    }
}

// Singleton instance
export const orchestrator = new AgentOrchestrator();

// Export for custom instances
export { AgentOrchestrator };

// ============================================
// CONVENIENCE FUNCTIONS
// ============================================

/**
 * Run a single task and wait for result
 */
export async function runTask(
    agentType: AgentType,
    task: string,
    options?: {
        priority?: TaskPriority;
        userId?: string;
        timeout?: number;
    }
): Promise<{ success: boolean; result?: unknown; error?: string }> {
    return new Promise((resolve) => {
        const submittedTask = orchestrator.submit(agentType, task, options);

        // Subscribe to task completion
        const unsubscribe = orchestrator.on("task:completed", (event) => {
            if (event.taskId === submittedTask.id) {
                unsubscribe();
                resolve({ success: true, result: event.data.result });
            }
        });

        const unsubscribeFail = orchestrator.on("task:failed", (event) => {
            if (event.taskId === submittedTask.id) {
                unsubscribeFail();
                resolve({ success: false, error: String(event.data.error) });
            }
        });
    });
}

/**
 * Run multiple tasks in parallel and wait for all
 */
export async function runTasks(
    tasks: Array<{ agentType: AgentType; task: string; priority?: TaskPriority }>
): Promise<Array<{ success: boolean; result?: unknown; error?: string }>> {
    return Promise.all(tasks.map((t) => runTask(t.agentType, t.task, { priority: t.priority })));
}
