import { createSystemClient } from "../supabase/system";
import { memoryService } from "./MemoryService";

export interface LoreEntry {
    id: string;
    content: string;
    category: string;
    sentiment: number;
    createdAt: Date;
}

export class CultureService {
    /**
     * Records a significant event or thought into the collective Lore
     */
    static async recordLore(content: string, category: string = 'general', agentId?: string) {
        try {
            const supabase = createSystemClient();

            // Generate embedding using the existing memory service brain
            const embedding = await memoryService.generateEmbedding(content);

            const { error } = await supabase
                .from('civilization_lore')
                .insert({
                    content,
                    embedding,
                    category,
                    origin_agent_id: agentId,
                    sentiment: this.calculateSentiment(content) // Simple heuristic for now
                });

            if (error) {
                console.error("[CultureService] Failed to record lore", error);
            } else {
                console.log(`[CultureService] Lore recorded: ${content.slice(0, 50)}...`);
            }
        } catch (error) {
            console.error("[CultureService] lore recording error", error);
        }
    }

    /**
     * Search the civilization's collective memory
     */
    static async searchLore(query: string, limit: number = 5) {
        const supabase = await createClient();
        const embedding = await memoryService.generateEmbedding(query);

        const { data, error } = await supabase.rpc('match_lore', {
            query_embedding: embedding,
            match_threshold: 0.7,
            match_count: limit
        });

        if (error) {
            console.error("[CultureService] Search error", error);
            return [];
        }

        return data || [];
    }

    /**
     * Simple sentiment analysis heuristic
     */
    private static calculateSentiment(text: string): number {
        const positive = ['success', 'profit', 'won', 'deployed', 'growth', 'victory', 'great'];
        const negative = ['fail', 'error', 'loss', 'lost', 'crisis', 'danger', 'stop'];

        let score = 0;
        const words = text.toLowerCase().split(/\W+/);

        words.forEach(word => {
            if (positive.includes(word)) score += 0.2;
            if (negative.includes(word)) score -= 0.2;
        });

        return Math.max(-1, Math.min(1, score));
    }
}
