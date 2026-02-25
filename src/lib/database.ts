import { supabase, createServerClient } from "./supabase";
import { OpenAIEmbeddings } from "@langchain/openai";

/**
 * Vector Store Client for Agent Memory
 * Uses Supabase pgvector for similarity search
 */
export class VectorStore {
    private embeddings: OpenAIEmbeddings;

    constructor(apiKey: string) {
        this.embeddings = new OpenAIEmbeddings({
            openAIApiKey: apiKey,
            modelName: "text-embedding-ada-002",
        });
    }

    /**
     * Store a memory with its embedding
     */
    async storeMemory(agentId: string, content: string, metadata?: Record<string, unknown>) {
        const embedding = await this.embeddings.embedQuery(content);

        const { data, error } = await supabase
            .from("memories")
            .insert({
                agent_id: agentId,
                content,
                embedding,
                metadata,
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    /**
     * Search memories by similarity
     */
    async searchMemories(
        query: string,
        options: {
            agentId?: string;
            threshold?: number;
            limit?: number;
        } = {}
    ) {
        const { agentId, threshold = 0.7, limit = 5 } = options;
        const queryEmbedding = await this.embeddings.embedQuery(query);

        const { data, error } = await supabase.rpc("match_memories", {
            query_embedding: queryEmbedding,
            match_threshold: threshold,
            match_count: limit,
            filter_agent_id: agentId || null,
        });

        if (error) throw error;
        return data;
    }

    /**
     * Get all memories for an agent
     */
    async getAgentMemories(agentId: string) {
        const { data, error } = await supabase
            .from("memories")
            .select("*")
            .eq("agent_id", agentId)
            .order("created_at", { ascending: false });

        if (error) throw error;
        return data;
    }

    /**
     * Delete a memory
     */
    async deleteMemory(memoryId: string) {
        const { error } = await supabase
            .from("memories")
            .delete()
            .eq("id", memoryId);

        if (error) throw error;
    }
}

/**
 * Agent Database Operations
 */
export const agentDb = {
    async getAll() {
        const { data, error } = await supabase
            .from("agents")
            .select("*")
            .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
    },

    async getById(id: string) {
        const { data, error } = await supabase
            .from("agents")
            .select("*")
            .eq("id", id)
            .single();
        if (error) throw error;
        return data;
    },

    async updateStatus(id: string, status: string, currentTask?: string, progress?: number) {
        const { data, error } = await supabase
            .from("agents")
            .update({
                status,
                current_task: currentTask,
                progress,
                last_active_at: new Date().toISOString(),
            })
            .eq("id", id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async create(agent: { name: string; type: string }) {
        const { data, error } = await supabase
            .from("agents")
            .insert(agent)
            .select()
            .single();
        if (error) throw error;
        return data;
    },
};

/**
 * Mission Database Operations
 */
export const missionDb = {
    async getAll() {
        const { data, error } = await supabase
            .from("missions")
            .select("*")
            .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
    },

    async create(mission: { name: string; description: string; assigned_agents?: string[] }) {
        const { data, error } = await supabase
            .from("missions")
            .insert(mission)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async updateProgress(id: string, progress: number, status?: string) {
        const update: Record<string, unknown> = { progress };
        if (status) update.status = status;
        if (status === "completed") update.completed_at = new Date().toISOString();

        const { data, error } = await supabase
            .from("missions")
            .update(update)
            .eq("id", id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },
};

/**
 * Log Database Operations
 */
export const logDb = {
    async create(log: {
        agent_id: string;
        mission_id?: string;
        type: "thought" | "action" | "observation" | "error";
        content: string;
        tool_name?: string;
        tool_input?: Record<string, unknown>;
        tool_output?: string;
    }) {
        const { data, error } = await supabase
            .from("agent_logs")
            .insert(log)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    async getByAgent(agentId: string, limit = 50) {
        const { data, error } = await supabase
            .from("agent_logs")
            .select("*")
            .eq("agent_id", agentId)
            .order("created_at", { ascending: false })
            .limit(limit);
        if (error) throw error;
        return data;
    },

    async getByMission(missionId: string) {
        const { data, error } = await supabase
            .from("agent_logs")
            .select("*")
            .eq("mission_id", missionId)
            .order("created_at", { ascending: true });
        if (error) throw error;
        return data;
    },
};
