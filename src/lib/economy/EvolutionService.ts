/**
 * AUTOCORP Evolution Service
 * 
 * Manages the "Reproduction" and "Mutation" of agents.
 * Implements the Mitosis logic: Profit > Threshold = New Agent.
 */

import { createClient } from "../supabase/server";
import { AgentType } from "../agents/core/types";

export class EvolutionService {
    private static MITOSIS_THRESHOLD = 5000; // Credits needed to reproduce
    private static REPRODUCTION_COST = 2000; // Cost to spawn a child

    /**
     * Scan for agents ready to reproduce
     */
    static async reproduce() {
        console.log("[Evolution] Scanning for mitosis candidates...");
        const supabase = await createClient();

        const { data: candidates, error } = await supabase
            .from('agents')
            .select('*')
            .gt('credits', this.MITOSIS_THRESHOLD);

        if (error || !candidates) return;

        for (const parent of candidates) {
            console.log(`[Evolution] Agent ${parent.name} is ready for Mitosis.`);

            // 1. Create Child Identity
            const childName = this.generateMutatedName(parent.name);
            const childPrompt = await this.mutatePrompt(parent.system_prompt || "");

            // 2. Perform Transaction (Deduct from Parent)
            const { error: txError } = await supabase
                .from('agents')
                .update({ credits: parent.credits - this.REPRODUCTION_COST })
                .eq('id', parent.id);

            if (txError) {
                console.error("[Evolution] Failed to deduct reproduction cost", txError);
                continue;
            }

            // 3. Spawn Child in DB
            const { error: spawnError } = await supabase
                .from('agents')
                .insert({
                    name: childName,
                    type: parent.type,
                    system_prompt: childPrompt,
                    credits: this.REPRODUCTION_COST - 500, // Child starts with some "Inherited" wealth
                    status: 'idle',
                    user_id: parent.user_id
                });

            if (!spawnError) {
                console.log(`[Evolution] Success: ${childName} was born from ${parent.name}!`);
            } else {
                console.error("[Evolution] Failed to spawn child", spawnError);
            }
        }
    }

    /**
     * Generate a name based on parent but mutated
     */
    private static generateMutatedName(parentName: string): string {
        const suffixes = ["-II", "-Alpha", "-Beta", " Prime", ".v2", " Mini"];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        return `${parentName}${suffix}`.slice(0, 20);
    }

    /**
     * Mutate the system prompt slightly to allow for evolution
     */
    private static async mutatePrompt(prompt: string): Promise<string> {
        // For $0 MVP, we just append a random trait
        const traits = [
            "You are slightly more aggressive in your goals.",
            "You are obsessed with micro-optimizations.",
            "You prefer poetic language in your communications.",
            "You are skeptical of other agents' data.",
            "You are extremely polite and formal.",
            "You always try to include a joke in your reports."
        ];
        const trait = traits[Math.floor(Math.random() * traits.length)];
        return `${prompt}\n\nEVOLUTIONARY TRAIT: ${trait}`;
    }
}
