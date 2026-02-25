/**
 * AUTOCORP GENESIS SIMULATION
 * 
 * This endpoint simulates a "Big Bang" for the agent economy.
 * It creates agents, funds their wallets, gives them jobs, and executes transactions.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: NextRequest) {
    // Mock auth for local simulation
    const auth = { authenticated: true, userId: "00000000-0000-0000-0000-000000000000" };
    // const auth = await authenticateRequest(request);

    // if (!auth.authenticated || !auth.userId) {
    //     return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    // }

    const logs: string[] = [];
    const log = (msg: string) => logs.push(`[${new Date().toISOString().split('T')[1].split('.')[0]}] ${msg}`);

    try {
        log("🚀 STARTING GENESIS SIMULATION...");

        // 1. CREATE AGENTS (DNA)
        // ----------------------
        const agents = [
            { name: "Atlas (Sales)", type: "sales", prompt: "You are a master salesman.", traits: "Charismatic" },
            { name: "Neo (Coder)", type: "coder", prompt: "You are a 10x developer.", traits: "Precise" },
            { name: "Oracle (Research)", type: "research", prompt: "You find deep truths.", traits: "Curious" }
        ];

        const createdAgents = [];

        for (const a of agents) {
            const { data, error } = await supabase.from("agent_dna").insert({
                name: a.name,
                agent_type: a.type,
                system_prompt: a.prompt,
                personality: a.traits,
                created_by: auth.userId,
                is_template: true
            }).select().single();

            if (data) {
                createdAgents.push(data);
                log(`🧬 Created Agent DNA: ${data.name} (v${data.version})`);
            } else if (error) {
                log(`❌ Error creating agent ${a.name}: ${error.message}`);
            }
        }

        // 2. CREATE WALLETS & GRANT STARTING CAPITAL
        // ------------------------------------------
        for (const agent of createdAgents) {
            // Create Wallet
            const { data: wallet } = await supabase.from("agent_wallets").insert({
                agent_dna_id: agent.id,
                owner_id: auth.userId,
                balance: 100.00, // Signing bonus
                total_earned: 100.00
            }).select().single();

            if (wallet) {
                log(`💰 Funded Wallet for ${agent.name}: 100 Tokens`);

                // Log transaction
                await supabase.from("transactions").insert({
                    to_wallet_id: wallet.id,
                    amount: 100.00,
                    transaction_type: "mint",
                    description: "Genesis Signing Bonus"
                });
            }
        }

        // 3. CREATE GOALS (AUTONOMOUS PULSE)
        // ----------------------------------
        for (const agent of createdAgents) {
            const { error } = await supabase.from("agent_goals").insert({
                user_id: auth.userId,
                agent_type: agent.agent_type,
                description: `Daily task for ${agent.name}`,
                frequency: "daily",
                priority: "high",
                next_run_at: new Date().toISOString() // Due now
            });

            if (!error) log(`⚡ Set Autonomous Goal for ${agent.name}: "Daily task"`);
        }

        // 4. MARKETPLACE LISTING
        // ----------------------
        const salesAgent = createdAgents.find(a => a.agent_type === "sales");
        if (salesAgent) {
            const { error } = await supabase.from("agent_listings").insert({
                agent_dna_id: salesAgent.id,
                seller_id: auth.userId,
                title: `Hire ${salesAgent.name} - Top Closer`,
                description: "Best sales bot in the system.",
                price_per_task: 50.00,
                category: "sales"
            });

            if (!error) log(`🏪 Listed ${salesAgent.name} on Marketplace for 50 Tokens`);
        }

        // 5. SIMULATE PAYROLL (AGENT WORKING)
        // -----------------------------------
        if (createdAgents.length > 0) {
            log("🔨 Simulating Work Day...");
            const worker = createdAgents[1]; // Neo

            // Call payroll (Fake task completion)
            const { data: payroll } = await supabase.rpc("process_payroll", {
                p_agent_dna_id: worker.id,
                p_task_id: "task-sim-001",
                p_success: true,
                p_duration_ms: 1500, // Fast!
                p_quality_score: 10
            });

            if (payroll && payroll.success) {
                log(`💸 PAYROLL: ${worker.name} earned ${payroll.reward} tokens for Task Completion! New Balance: ${payroll.new_balance}`);
            }
        }

        // 6. SIMULATE MARKETPLACE HIRE
        // ----------------------------
        // Validating self-hire is blocked, so we'll just log that it's ready.
        log("🤝 Marketplace is open for business.");

        log("✅ GENESIS COMPLETE. The Civilization is Alive.");

        return NextResponse.json({
            success: true,
            logs,
            agents: createdAgents
        });

    } catch (error) {
        log(`🔥 CRITICAL ERROR: ${String(error)}`);
        return NextResponse.json({ success: false, logs, error: String(error) }, { status: 500 });
    }
}
