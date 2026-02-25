
import { createClient } from "../supabase/server";

export class ReaperService {

    /**
     * The Scythe: Culls agents who have run out of money.
     * Returns the count of agents "reaped".
     */
    static async cull(): Promise<number> {
        const supabase = await createClient();

        // Find bankrupt agents who are not already dead
        const { data: bankruptAgents, error } = await supabase
            .from('agents')
            .select('id, name, credits')
            .lte('credits', 0)
            .neq('status', 'deceased');

        if (error || !bankruptAgents || bankruptAgents.length === 0) {
            return 0;
        }

        console.log(`[Reaper] 💀 Scythe detected ${bankruptAgents.length} bankrupt agents.`);

        // Execute them
        const { error: updateError } = await supabase
            .from('agents')
            .update({ status: 'deceased' })
            .in('id', bankruptAgents.map(a => a.id));

        if (updateError) {
            console.error("[Reaper] Scythe jammed:", updateError);
            return 0;
        }

        bankruptAgents.forEach(a => {
            console.log(`[Reaper] ⚰️ RIP ${a.name} (Credits: ${a.credits})`);
        });

        return bankruptAgents.length;
    }

    /**
     * Enforce Population Cap (Birth Control)
     * Returns true if reproduction is allowed.
     */
    static async canReproduce(limit: number = 50): Promise<boolean> {
        const supabase = await createClient();

        const { count, error } = await supabase
            .from('agents')
            .select('id', { count: 'exact', head: true })
            .neq('status', 'deceased'); // Only count the living

        if (error) {
            console.error("[Reaper] Census failed:", error);
            return false; // Fail safe
        }

        if (count !== null && count >= limit) {
            console.warn(`[Reaper] 🛡️ Population limit reached (${count}/${limit}). reproduction disabled.`);
            return false;
        }

        return true;
    }

    /**
     * Apply Cost of Living Tax
     * Charges every living agent a small fee.
     */
    static async collectTaxes(amount: number = 0.5): Promise<void> {
        const supabase = await createClient();

        // We can do this in SQL for efficiency, but for now we do it via RPC or simple update if small scale.
        // Since we don't have a bulk decrement RPC ready, we'll iterate or use a raw query if possible.
        // For safety/speed in this MVP, we'll assume the BankService or Heartbeat handles individual tax, 
        // OR we can try to run a raw SQL query if we had access. 
        // Let's rely on the AgentWorker "execution_fee" for active tax, 
        // but "passive tax" (existential dread) should be applied here.

        // Fetch all living agents
        const { data: agents } = await supabase
            .from('agents')
            .select('id, credits')
            .neq('status', 'deceased')
            .gt('credits', 0);

        if (!agents) return;

        // Bulk updates are hard in Supabase JS without RPC for different values, 
        // but for SAME decrement it's easier? No, update takes a value.
        // We will loop for now (MVP). Future optimization: 'decrement_credits' RPC.

        for (const agent of agents) {
            await supabase
                .from('agents')
                .update({ credits: agent.credits - amount })
                .eq('id', agent.id);
        }

        console.log(`[Reaper] 💸 Collected taxes from ${agents.length} agents.`);
    }
}
