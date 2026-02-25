export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export interface Database {
    public: {
        Tables: {
            agents: {
                Row: {
                    id: string;
                    name: string;
                    type: "sales" | "research" | "outreach" | "analyst" | "marketing" | "coder";
                    status: "idle" | "running" | "completed" | "error";
                    current_task: string | null;
                    progress: number;
                    tasks_completed: number;
                    success_rate: number;
                    avg_duration: string;
                    created_at: string;
                    last_active_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    type: "sales" | "research" | "outreach" | "analyst" | "marketing" | "coder";
                    status?: "idle" | "running" | "completed" | "error";
                    current_task?: string | null;
                    progress?: number;
                    tasks_completed?: number;
                    success_rate?: number;
                    avg_duration?: string;
                    created_at?: string;
                    last_active_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    type?: "sales" | "research" | "outreach" | "analyst";
                    status?: "idle" | "running" | "completed" | "error";
                    current_task?: string | null;
                    progress?: number;
                    tasks_completed?: number;
                    success_rate?: number;
                    avg_duration?: string;
                    created_at?: string;
                    last_active_at?: string;
                };
            };
            missions: {
                Row: {
                    id: string;
                    name: string;
                    description: string;
                    status: "pending" | "active" | "completed" | "failed";
                    assigned_agents: string[];
                    progress: number;
                    created_at: string;
                    completed_at: string | null;
                };
                Insert: {
                    id?: string;
                    name: string;
                    description: string;
                    status?: "pending" | "active" | "completed" | "failed";
                    assigned_agents?: string[];
                    progress?: number;
                    created_at?: string;
                    completed_at?: string | null;
                };
                Update: {
                    id?: string;
                    name?: string;
                    description?: string;
                    status?: "pending" | "active" | "completed" | "failed";
                    assigned_agents?: string[];
                    progress?: number;
                    created_at?: string;
                    completed_at?: string | null;
                };
            };
            agent_logs: {
                Row: {
                    id: string;
                    agent_id: string;
                    mission_id: string | null;
                    type: "thought" | "action" | "observation" | "error";
                    content: string;
                    tool_name: string | null;
                    tool_input: Json | null;
                    tool_output: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    agent_id: string;
                    mission_id?: string | null;
                    type: "thought" | "action" | "observation" | "error";
                    content: string;
                    tool_name?: string | null;
                    tool_input?: Json | null;
                    tool_output?: string | null;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    agent_id?: string;
                    mission_id?: string | null;
                    type?: "thought" | "action" | "observation" | "error";
                    content?: string;
                    tool_name?: string | null;
                    tool_input?: Json | null;
                    tool_output?: string | null;
                    created_at?: string;
                };
            };
            memories: {
                Row: {
                    id: string;
                    agent_id: string;
                    content: string;
                    embedding: number[] | null;
                    metadata: Json | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    agent_id: string;
                    content: string;
                    embedding?: number[] | null;
                    metadata?: Json | null;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    agent_id?: string;
                    content?: string;
                    embedding?: number[] | null;
                    metadata?: Json | null;
                    created_at?: string;
                };
            };
        };
        Views: Record<string, never>;
        Functions: {
            match_memories: {
                Args: {
                    query_embedding: number[];
                    match_threshold: number;
                    match_count: number;
                    filter_agent_id?: string;
                };
                Returns: {
                    id: string;
                    agent_id: string;
                    content: string;
                    similarity: number;
                }[];
            };
        };
        Enums: Record<string, never>;
    };
}
