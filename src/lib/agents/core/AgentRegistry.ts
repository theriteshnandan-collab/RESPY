/**
 * AUTOCORP AgentRegistry
 * Tracks all active agents, their status, and metrics
 */

import { AgentType, AgentStatus, AgentMetrics, AgentConfig, AGENT_CONFIGS, DEFAULT_RETRY_CONFIG } from "./types";
import { eventBus, createEvent } from "./EventBus";

interface RegisteredAgent {
    id: string;
    type: AgentType;
    name: string;
    status: AgentStatus;
    currentTaskId?: string;
    createdAt: Date;
    lastActiveAt?: Date;
    tasksCompleted: number;
    tasksFailed: number;
    totalExecutionMs: number;
}

/**
 * AgentRegistry - Central registry for all agents in the system
 */
class AgentRegistry {
    private agents: Map<string, RegisteredAgent> = new Map();
    private agentCounter = 0;
    private maxAgentsPerType: Map<AgentType, number> = new Map();

    constructor() {
        // Initialize max agents per type from configs
        for (const [type, config] of Object.entries(AGENT_CONFIGS)) {
            this.maxAgentsPerType.set(type as AgentType, config.maxConcurrent || 5);
        }
    }

    /**
     * Register a new agent
     */
    register(type: AgentType, name?: string): RegisteredAgent {
        const agentId = `agent-${type}-${Date.now()}-${++this.agentCounter}`;
        const config = AGENT_CONFIGS[type];

        const agent: RegisteredAgent = {
            id: agentId,
            type,
            name: name || `${config?.name || "Agent"}-${this.agentCounter}`,
            status: "idle",
            createdAt: new Date(),
            tasksCompleted: 0,
            tasksFailed: 0,
            totalExecutionMs: 0,
        };

        this.agents.set(agentId, agent);

        eventBus.emit(createEvent("agent:spawn", {
            agentId,
            type,
            name: agent.name,
        }, { agentId }));

        return agent;
    }

    /**
     * Unregister an agent
     */
    unregister(agentId: string): boolean {
        const agent = this.agents.get(agentId);
        if (!agent) return false;

        // Can't unregister busy agents
        if (agent.status === "running") {
            console.warn(`[AgentRegistry] Cannot unregister running agent: ${agentId}`);
            return false;
        }

        this.agents.delete(agentId);

        eventBus.emit(createEvent("agent:terminate", {
            agentId,
            type: agent.type,
            tasksCompleted: agent.tasksCompleted,
        }, { agentId }));

        return true;
    }

    /**
     * Get an idle agent of the specified type
     */
    getIdleAgent(type: AgentType): RegisteredAgent | null {
        for (const agent of this.agents.values()) {
            if (agent.type === type && agent.status === "idle") {
                return agent;
            }
        }
        return null;
    }

    /**
     * Get or create an idle agent of the specified type
     */
    acquireAgent(type: AgentType): RegisteredAgent | null {
        // First, try to get an existing idle agent
        const idleAgent = this.getIdleAgent(type);
        if (idleAgent) {
            return idleAgent;
        }

        // Check if we can create a new agent
        const currentCount = this.getAgentCountByType(type);
        const maxCount = this.maxAgentsPerType.get(type) || 5;

        if (currentCount >= maxCount) {
            return null; // At capacity
        }

        // Create new agent
        return this.register(type);
    }

    /**
     * Mark agent as busy with a task
     */
    assignTask(agentId: string, taskId: string): boolean {
        const agent = this.agents.get(agentId);
        if (!agent || agent.status !== "idle") return false;

        agent.status = "running";
        agent.currentTaskId = taskId;
        agent.lastActiveAt = new Date();

        eventBus.emit(createEvent("agent:busy", {
            agentId,
            taskId,
        }, { agentId, taskId }));

        return true;
    }

    /**
     * Mark agent as idle after completing a task
     */
    releaseAgent(agentId: string, success: boolean, executionMs: number): boolean {
        const agent = this.agents.get(agentId);
        if (!agent) return false;

        if (success) {
            agent.tasksCompleted++;
        } else {
            agent.tasksFailed++;
        }
        agent.totalExecutionMs += executionMs;
        agent.status = "idle";
        agent.currentTaskId = undefined;
        agent.lastActiveAt = new Date();

        eventBus.emit(createEvent("agent:idle", {
            agentId,
            success,
            executionMs,
        }, { agentId }));

        return true;
    }

    /**
     * Mark agent as errored
     */
    markError(agentId: string, error: Error): void {
        const agent = this.agents.get(agentId);
        if (!agent) return;

        agent.status = "error";
        agent.tasksFailed++;

        eventBus.emit(createEvent("agent:error", {
            agentId,
            error: error.message,
        }, { agentId }));
    }

    /**
     * Get agent by ID
     */
    getAgent(agentId: string): RegisteredAgent | undefined {
        return this.agents.get(agentId);
    }

    /**
     * Get all agents
     */
    getAllAgents(): RegisteredAgent[] {
        return Array.from(this.agents.values());
    }

    /**
     * Get agents by type
     */
    getAgentsByType(type: AgentType): RegisteredAgent[] {
        return this.getAllAgents().filter((a) => a.type === type);
    }

    /**
     * Get count of agents by type
     */
    getAgentCountByType(type: AgentType): number {
        return this.getAgentsByType(type).length;
    }

    /**
     * Get agents by status
     */
    getAgentsByStatus(status: AgentStatus): RegisteredAgent[] {
        return this.getAllAgents().filter((a) => a.status === status);
    }

    /**
     * Get metrics for all agents
     */
    getMetrics(): AgentMetrics[] {
        return this.getAllAgents().map((agent) => ({
            id: agent.id,
            type: agent.type,
            status: agent.status,
            tasksCompleted: agent.tasksCompleted,
            tasksFailed: agent.tasksFailed,
            averageDurationMs: agent.tasksCompleted > 0
                ? agent.totalExecutionMs / agent.tasksCompleted
                : 0,
            lastActiveAt: agent.lastActiveAt,
            currentTaskId: agent.currentTaskId,
        }));
    }

    /**
     * Get config for an agent type
     */
    getConfig(type: AgentType): AgentConfig {
        const partial = AGENT_CONFIGS[type] || {};
        return {
            id: `config-${type}`,
            type,
            name: partial.name || "Agent",
            systemPrompt: "",
            tools: partial.tools || [],
            maxConcurrent: partial.maxConcurrent || 5,
            timeout: partial.timeout || 60000,
            retryPolicy: DEFAULT_RETRY_CONFIG,
        };
    }

    /**
     * Get capacity info
     */
    getCapacity(): { total: number; idle: number; running: number; byType: Record<AgentType, { current: number; max: number }> } {
        const all = this.getAllAgents();
        const byType: Record<string, { current: number; max: number }> = {};

        for (const type of Object.keys(AGENT_CONFIGS) as AgentType[]) {
            byType[type] = {
                current: all.filter((a) => a.type === type).length,
                max: this.maxAgentsPerType.get(type) || 5,
            };
        }

        return {
            total: all.length,
            idle: all.filter((a) => a.status === "idle").length,
            running: all.filter((a) => a.status === "running").length,
            byType: byType as Record<AgentType, { current: number; max: number }>,
        };
    }

    /**
     * Clear all idle agents (for cleanup)
     */
    clearIdleAgents(): number {
        let cleared = 0;
        for (const [id, agent] of this.agents) {
            if (agent.status === "idle") {
                this.agents.delete(id);
                cleared++;
            }
        }
        return cleared;
    }
}

// Singleton instance
export const agentRegistry = new AgentRegistry();

// Export for custom instances
export { AgentRegistry };
