/**
 * AUTOCORP Agent Types
 * Core type definitions for the agent orchestration system
 */

// ============================================
// AGENT TYPES & CONFIGS
// ============================================

export type AgentType = "sales" | "research" | "marketing" | "coder" | "general" | "outreach" | "analyst" | "architect";

export type AgentStatus = "idle" | "queued" | "running" | "completed" | "error" | "cancelled" | "deceased";

export type TaskPriority = "critical" | "high" | "normal" | "low";

export interface AgentConfig {
    id: string;
    type: AgentType;
    name: string;
    systemPrompt: string;
    tools: string[];
    maxConcurrent: number;
    timeout: number; // ms
    retryPolicy: RetryConfig;
}

export interface RetryConfig {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
}

// ============================================
// TASK DEFINITIONS
// ============================================

export interface Task {
    id: string;
    agentType: AgentType;
    priority: TaskPriority;
    payload: TaskPayload;
    status: TaskStatus;
    createdAt: Date;
    startedAt?: Date;
    completedAt?: Date;
    assignedAgentId?: string;
    retryCount: number;
    maxRetries: number;
    timeout: number;
    userId?: string;
    missionId?: string;
}

export interface TaskPayload {
    task: string;
    context?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
}

export type TaskStatus = "queued" | "running" | "completed" | "failed" | "cancelled" | "timeout" | "waiting";

// ============================================
// AGENT EVENTS (for streaming)
// ============================================

export type AgentEventType =
    | "agent:spawn"
    | "agent:idle"
    | "agent:busy"
    | "agent:error"
    | "agent:terminate"
    | "agent:waiting"
    | "task:queued"
    | "task:started"
    | "task:progress"
    | "task:completed"
    | "task:failed"
    | "thought"
    | "action"
    | "observation"
    | "tool:call"
    | "tool:result"
    | "agent:chat"
    | "task:delegate";

export interface AgentEvent {
    type: AgentEventType;
    agentId?: string;
    taskId?: string;
    timestamp: Date;
    data: Record<string, unknown>;
}

// ============================================
// EXECUTION CONTEXT
// ============================================

export interface ExecutionContext {
    taskId: string;
    agentId: string;
    agentType: AgentType;
    userId?: string;
    missionId?: string;
    startTime: Date;
    timeout: number;
    abortController: AbortController;
    onEvent: (event: AgentEvent) => void;
}

// ============================================
// TOOL EXECUTION
// ============================================

export interface ToolCall {
    id: string;
    name: string;
    input: Record<string, unknown>;
    timestamp: Date;
}

export interface ToolResult {
    callId: string;
    name: string;
    success: boolean;
    output?: unknown;
    error?: string;
    durationMs: number;
}

// ============================================
// METRICS & MONITORING
// ============================================

export interface AgentMetrics {
    id: string;
    type: AgentType;
    status: AgentStatus;
    tasksCompleted: number;
    tasksFailed: number;
    averageDurationMs: number;
    lastActiveAt?: Date;
    currentTaskId?: string;
}

export interface OrchestratorMetrics {
    totalAgents: number;
    activeAgents: number;
    idleAgents: number;
    queuedTasks: number;
    runningTasks: number;
    completedTasks: number;
    failedTasks: number;
    averageQueueTime: number;
    averageExecutionTime: number;
}

// ============================================
// DEFAULT CONFIGS
// ============================================

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxAttempts: 3,
    baseDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
};

export const AGENT_CONFIGS: Record<AgentType, Partial<AgentConfig>> = {
    sales: {
        name: "SalesAgent",
        maxConcurrent: 3,
        timeout: 120000, // 2 min
        tools: ["lead_generator", "api_caller", "web_scraper", "delegate_task"],
    },
    research: {
        name: "ResearchBot",
        maxConcurrent: 5,
        timeout: 180000, // 3 min
        tools: ["web_scraper", "api_caller", "current_time", "delegate_task"],
    },
    marketing: {
        name: "GrowthGenius",
        maxConcurrent: 3,
        timeout: 90000, // 90 sec
        tools: ["api_caller", "current_time", "delegate_task"],
    },
    coder: {
        name: "DevBot",
        maxConcurrent: 2,
        timeout: 300000, // 5 min
        tools: ["file_writer", "calculator", "api_caller", "delegate_task"],
    },
    general: {
        name: "GeneralAgent",
        maxConcurrent: 10,
        timeout: 60000, // 1 min
        tools: ["web_scraper", "api_caller", "calculator", "current_time", "delegate_task"],
    },
    outreach: {
        name: "OutreachBot",
        maxConcurrent: 3,
        timeout: 120000,
        tools: ["lead_generator", "api_caller", "delegate_task"],
    },
    analyst: {
        name: "AnalystBot",
        maxConcurrent: 4,
        timeout: 240000, // 4 min
        tools: ["web_scraper", "api_caller", "calculator", "delegate_task"],
    },
    architect: {
        name: "Architect",
        maxConcurrent: 1, // Only one Architect at a time
        timeout: 600000, // 10 min (audits are slow)
        tools: ["read_codebase", "run_audit", "propose_change", "web_scraper"],
    },
};

// Priority weights for queue ordering
export const PRIORITY_WEIGHTS: Record<TaskPriority, number> = {
    critical: 1000,
    high: 100,
    normal: 10,
    low: 1,
};
