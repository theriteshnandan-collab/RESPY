export type AgentStatus = "idle" | "running" | "completed" | "error";

export type AgentType = "sales" | "research" | "outreach" | "analyst" | "marketing" | "coder";

export interface AgentLog {
    id: string;
    timestamp: Date;
    type: "thought" | "action" | "observation" | "error";
    content: string;
}

export interface Agent {
    id: string;
    name: string;
    type: AgentType;
    status: AgentStatus;
    currentTask: string | null;
    progress: number; // 0-100
    logs: AgentLog[];
    metrics: {
        tasksCompleted: number;
        successRate: number;
        avgDuration: string;
        revenue: number; // New metric for "Efficiency"
        leadsFound: number; // New metric for "Leads"
    };
    createdAt: Date;
    lastActiveAt?: Date; // Optional
}

export interface Mission {
    id: string;
    name: string;
    description: string;
    status: "pending" | "active" | "completed" | "failed";
    assignedAgents: string[];
    progress: number;
    createdAt: Date;
}
