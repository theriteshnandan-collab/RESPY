import { createClient as createBrowserClient } from "../supabase/client";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini for embeddings
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export interface Memory {
    id: string;
    agentId: string;
    content: string;
    metadata?: Record<string, any>;
    createdAt: Date;
    similarity?: number;
}

export class MemoryService {
    private supabase: any;

    private async getClient() {
        if (this.supabase) return this.supabase;

        if (typeof window === 'undefined') {
            const { createSystemClient } = await import("../supabase/system");
            this.supabase = createSystemClient();
        } else {
            this.supabase = createBrowserClient();
        }
        return this.supabase;
    }

    /**
     * Generate embedding for text content using Gemini
     */
    async generateEmbedding(text: string): Promise<number[]> {
        try {
            const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
            const result = await model.embedContent(text);
            return result.embedding.values;
        } catch (error) {
            console.error("Failed to generate embedding:", error);
            throw error;
        }
    }

    /**
     * Store a new memory with its embedding
     */
    async storeMemory(
        agentId: string,
        content: string,
        metadata?: Record<string, any>
    ): Promise<Memory | null> {
        try {
            const supabase = await this.getClient();
            const embedding = await this.generateEmbedding(content);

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

            if (error) {
                console.error("Failed to store memory:", error);
                return null;
            }

            return {
                id: data.id,
                agentId: data.agent_id,
                content: data.content,
                metadata: data.metadata,
                createdAt: new Date(data.created_at),
            };
        } catch (error) {
            console.error("Memory storage error:", error);
            return null;
        }
    }

    /**
     * Search memories by semantic similarity
     */
    async searchMemories(
        query: string,
        options: {
            agentId?: string;
            limit?: number;
            threshold?: number;
        } = {}
    ): Promise<Memory[]> {
        const { agentId, limit = 5, threshold = 0.7 } = options;

        try {
            const supabase = await this.getClient();
            const queryEmbedding = await this.generateEmbedding(query);

            const { data, error } = await supabase.rpc("match_memories", {
                query_embedding: queryEmbedding,
                match_threshold: threshold,
                match_count: limit,
                filter_agent_id: agentId || null,
            });

            if (error) {
                console.error("Memory search error:", error);
                return [];
            }

            return (data || []).map((row: any) => ({
                id: row.id,
                agentId: row.agent_id,
                content: row.content,
                similarity: row.similarity,
                createdAt: new Date(),
            }));
        } catch (error) {
            console.error("Memory search failed:", error);
            return [];
        }
    }

    /**
     * Get all memories for an agent
     */
    async getAgentMemories(agentId: string, limit = 50): Promise<Memory[]> {
        const supabase = await this.getClient();
        const { data, error } = await supabase
            .from("memories")
            .select("*")
            .eq("agent_id", agentId)
            .order("created_at", { ascending: false })
            .limit(limit);

        if (error) {
            console.error("Failed to fetch memories:", error);
            return [];
        }

        return (data || []).map((row: any) => ({
            id: row.id,
            agentId: row.agent_id,
            content: row.content,
            metadata: row.metadata,
            createdAt: new Date(row.created_at),
        }));
    }

    /**
     * Delete a memory
     */
    async deleteMemory(memoryId: string): Promise<boolean> {
        const supabase = await this.getClient();
        const { error } = await supabase
            .from("memories")
            .delete()
            .eq("id", memoryId);

        return !error;
    }
}

// Export singleton instance
export const memoryService = new MemoryService();
