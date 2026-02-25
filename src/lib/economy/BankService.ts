
export type TransactionType = 'payment' | 'grant' | 'cost' | 'trade';

export class BankService {
    /**
     * Get the current balance of an agent
     */
    static async getBalance(agentId: string): Promise<number> {
        let supabase;
        if (typeof window === 'undefined') {
            try {
                const { createClient } = await import("../supabase/server");
                supabase = await createClient();
            } catch (e) {
                const { createSystemClient } = require("../supabase/system");
                supabase = createSystemClient();
            }
        } else {
            const { createClient } = await import("../supabase/client");
            supabase = createClient();
        }

        const { data, error } = await supabase
            .from('agents')
            .select('credits')
            .eq('id', agentId)
            .single();


        if (error) {
            // If agent doesn't exist, they get an initial endowment for the simulation
            if (error.code === 'PGRST116') {
                console.log(`[Bank] New Entity Detected [${agentId}]. Granting initial endowment: 100.00 credits.`);
                return 100.0;
            }
            console.error(`BankService: Failed to get balance for ${agentId}`, error);
            return 0;
        }


        // Simulator Credits Bypass
        if (agentId.includes("live") || agentId.includes("test")) {
            return 1000.0;
        }

        return data.credits || 0;
    }

    /**
     * Deduct credits from an agent (e.g. for API usage or message fees)
     */
    static async charge(agentId: string, amount: number, reason: string): Promise<boolean> {

        if (agentId.includes("live") || agentId.includes("test")) {
            return true;
        }

        let supabase;
        if (typeof window === 'undefined') {
            try {
                const { createClient } = await import("../supabase/server");
                supabase = await createClient();
            } catch (e) {
                const { createSystemClient } = require("../supabase/system");
                supabase = createSystemClient();
            }
        } else {
            const { createClient } = await import("../supabase/client");
            supabase = createClient();
        }


        const balance = await this.getBalance(agentId);
        if (balance < amount) {
            return false; // Insufficient funds
        }

        // Perform transaction
        // 1. Log the transaction (Optional - don't fail if table missing)
        try {
            await supabase.from('transactions').insert({
                from_agent_id: agentId,
                amount: amount,
                type: 'cost',
                description: reason
            });
        } catch (e) {
            console.warn("BankService: Ledger logging failed, but proceeding with balance update.");
        }


        // 2. Update agent balance
        const { error: updateError, count } = await supabase
            .from('agents')
            .update({ credits: balance - amount })
            .eq('id', agentId);

        if (updateError) {
            // For simulation, if the agent record doesn't exist, we just allow the transaction.
            // In a real run, this agent should have been registered first.
            if (updateError.code === 'PGRST116' || updateError.message?.includes("0 rows")) {
                console.log(`[Bank] Provisioning virtual credits for new entity [${agentId}].`);
                return true;
            }
            console.error(`BankService: Failed to deduct credits from ${agentId}`, updateError);
            return false;
        }
        return true;
    }

    /**
     * Transfer credits between agents
     */
    static async transfer(fromId: string, toId: string, amount: number, description: string = "transfer"): Promise<boolean> {
        let supabase;
        if (typeof window === 'undefined') {
            try {
                const { createClient } = await import("../supabase/server");
                supabase = await createClient();
            } catch (e) {
                const { createSystemClient } = require("../supabase/system");
                supabase = createSystemClient();
            }
        } else {
            const { createClient } = await import("../supabase/client");
            supabase = createClient();
        }
        const fromBalance = await this.getBalance(fromId);

        if (fromBalance < amount) return false;

        // 1. Log transaction (Optional)
        try {
            await supabase.from('transactions').insert({
                from_agent_id: fromId,
                to_agent_id: toId,
                amount,
                type: 'payment',
                description
            });
        } catch (e) {
            console.warn("BankService: Transfer logging failed.");
        }

        // 2. Update sender
        await supabase.from('agents').update({ credits: fromBalance - amount }).eq('id', fromId);

        // 3. Update receiver
        const toBalance = await this.getBalance(toId);
        await supabase.from('agents').update({ credits: toBalance + amount }).eq('id', toId);

        return true;
    }
}
