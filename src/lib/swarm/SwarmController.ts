import { createClient } from "../supabase/client";

interface AgentRecord {
    id: string;
    name: string;
    type: "sales" | "marketing" | "research" | "coder" | "general";
    status: "idle" | "running" | "completed" | "error";
    progress: number;
    tasks_completed: number;
    success_rate: number;
}

export interface WorkerConfig {
    id: string;
    type: "sales" | "marketing" | "research" | "coder" | "general";
    name: string;
    status: "idle" | "running" | "completed" | "error";
}

export interface ScalingMetrics {
    activeWorkers: number;
    queuedTasks: number;
    cpuLoad: number;
    recommendedWorkers: number;
}

/**
 * SwarmController - Manages automatic scaling of worker agents
 * Based on load and queue depth
 */
export class SwarmController {
    private supabase = createClient();
    private minWorkers = 2;
    private maxWorkers = 20;
    private tasksPerWorker = 3;

    /**
     * Get current fleet metrics
     */
    async getMetrics(): Promise<ScalingMetrics> {
        const { data: agents } = await this.supabase
            .from("agents")
            .select("*");

        const agentList = (agents || []) as AgentRecord[];
        const activeWorkers = agentList.filter(a => a.status === "running").length;

        // Simulate queue depth (in production, this would come from a real queue)
        const queuedTasks = Math.floor(Math.random() * 10);

        // Calculate recommended workers based on queue
        const recommendedWorkers = Math.min(
            this.maxWorkers,
            Math.max(this.minWorkers, Math.ceil(queuedTasks / this.tasksPerWorker))
        );

        return {
            activeWorkers,
            queuedTasks,
            cpuLoad: Math.min(100, (activeWorkers / this.maxWorkers) * 100),
            recommendedWorkers,
        };
    }

    /**
     * Spawn a new worker agent
     */
    async spawnWorker(type: WorkerConfig["type"]): Promise<WorkerConfig | null> {
        const workerNumber = Date.now() % 1000;
        const prefixes: Record<string, string> = {
            sales: "SAL",
            marketing: "MKT",
            research: "RES",
            coder: "DEV",
            general: "GEN",
        };

        const name = `UNIT-${prefixes[type]}-${workerNumber}`;

        const insertData: Partial<AgentRecord> = {
            name,
            type,
            status: "idle",
            progress: 0,
            tasks_completed: 0,
            success_rate: 100,
        };

        const { data, error } = await this.supabase
            .from("agents")
            .insert(insertData as any)
            .select()
            .single();

        if (error) {
            console.error("Failed to spawn worker:", error);
            return null;
        }

        const agent = data as AgentRecord;
        return {
            id: agent.id,
            type: agent.type,
            name: agent.name,
            status: agent.status,
        };
    }

    /**
     * Terminate an idle worker
     */
    async terminateWorker(workerId: string): Promise<boolean> {
        const { error } = await this.supabase
            .from("agents")
            .delete()
            .eq("id", workerId)
            .eq("status", "idle"); // Only delete idle workers

        return !error;
    }

    /**
     * Auto-scale based on current metrics
     */
    async autoScale(): Promise<{ action: string; count: number }> {
        const metrics = await this.getMetrics();
        const { data: idleAgents } = await this.supabase
            .from("agents")
            .select("*")
            .eq("status", "idle");

        const agentsList = (idleAgents || []) as AgentRecord[];
        const currentCount = agentsList.length;
        const diff = metrics.recommendedWorkers - currentCount;

        if (diff > 0) {
            // Need more workers - spawn them
            const types: WorkerConfig["type"][] = ["sales", "marketing", "research", "coder"];
            for (let i = 0; i < diff; i++) {
                const type = types[i % types.length];
                await this.spawnWorker(type);
            }
            return { action: "SCALE_UP", count: diff };
        } else if (diff < -2 && currentCount > this.minWorkers) {
            // Too many idle workers - terminate some
            const toTerminate = Math.min(Math.abs(diff), currentCount - this.minWorkers);
            const workers = agentsList.slice(0, toTerminate);
            for (const worker of workers) {
                await this.terminateWorker(worker.id);
            }
            return { action: "SCALE_DOWN", count: toTerminate };
        }

        return { action: "STABLE", count: 0 };
    }
}

export const swarmController = new SwarmController();
