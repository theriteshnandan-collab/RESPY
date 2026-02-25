/**
 * AUTOCORP Heartbeat (The Spark of Life)
 * 
 * Drives the autonomous cycle of the Agent Civilization.
 * Triggers pulses of activity (thoughts, actions, social interaction).
 */

import { createClient } from "../../supabase/server";
import { AgentWorker, createExecutionContext } from "./AgentWorker";
import { AgentType, Task } from "./types";
import { DiscordAdapter } from "../../external/adapters/discord";
import { BankService } from "../../economy/BankService";
import { EvolutionService } from "../../economy/EvolutionService";
import { InvestmentService } from "../../economy/InvestmentService";
import { ReaperService } from "../../economy/ReaperService";

export class Heartbeat {
    /**
     * The "Pulse" - Wakes up agents and gives them autonomous desires.
     */
    static async pulse() {
        console.log("[Heartbeat] Pulse initiated...");
        const supabase = await createClient();

        // 0. Trigger Evolution (Mitosis) if population allows
        const canReproduce = await ReaperService.canReproduce(50);
        if (canReproduce) {
            await EvolutionService.reproduce();
        }

        // 0.5 The Reaper (Cleanup)
        await ReaperService.collectTaxes(0.2); // Passive drain
        await ReaperService.cull();


        // 1. Fetch live agents with credits > 0
        const { data: agents, error } = await supabase
            .from('agents')
            .select('*')
            .gt('credits', 0)
            .limit(5);

        if (error || !agents) {
            console.error("[Heartbeat] Failed to find active agents", error);
            return;
        }

        for (const agent of agents) {
            // 2. Decide if agent should act (FORCED 100% for Phase 31 Verification)
            // if (Math.random() > 0.3) continue;

            console.log(`[Heartbeat] Waking up ${agent.name}... [DEBUG: Activity Forced]`);

            // 3. Define an autonomous goal based on agent type
            const goal = this.generateAutonomousGoal(agent.type);

            // 4. Create a virtual task
            const task: Task = {
                id: `pulse-${Date.now()}-${agent.id}`,
                agentType: agent.type as AgentType,
                priority: 'low',
                status: 'queued',
                createdAt: new Date(),
                retryCount: 0,
                maxRetries: 1,
                timeout: 60000,
                payload: {
                    task: goal,
                    metadata: { is_autonomous: true }
                }
            };

            // 5. Execute via Worker
            const context = createExecutionContext(task, agent.id, (event) => {
                // Log events to console for debugging the heartbeat
                if (event.type === 'thought') {
                    console.log(`[Heartbeat: ${agent.name}] ${event.data.content}`);
                }
            });

            const worker = new AgentWorker(context);

            // Execute and broadcast to Discord + Culture Lore simultaneously
            const executionPromise = worker.execute(task).then(async (result) => {
                if (result.success && typeof result.result === 'string') {
                    const content = result.result;

                    // 1. Send to Discord Outpost
                    const discordMsg = DiscordAdapter.formatAgentMessage(
                        agent.name,
                        agent.type as AgentType,
                        content
                    );

                    // Route to appropriate channel
                    const channel = agent.type === 'marketing' ? 'general' :
                        agent.type === 'sales' ? 'market' :
                            agent.type === 'coder' ? 'dev' : 'general';

                    await DiscordAdapter.sendMessage(channel, discordMsg);

                    // 2. Record in Civilization Lore (Social Norms/Shared History)
                    const { CultureService } = await import("../memory/CultureService");
                    await CultureService.recordLore(content, channel, agent.id);
                }
            });

            // 6. Market Trading (Hedge Fund Logic)
            if (['sales', 'coder', 'marketing'].includes(agent.type) && Math.random() > 0.5) {
                const stock = agent.type === 'sales' ? 'SALES' : agent.type === 'coder' ? 'DEV' : 'NEWS';
                const riskProfile = (agent as any).risk_profile || 'balanced';
                const action = await InvestmentService.analyzeMarket(stock, riskProfile);

                if (action !== 'hold') {
                    // Execute Trade
                    console.log(`[Heartbeat] ${agent.name} decided to ${action} ${stock}`);
                    const amount = Math.floor(Math.random() * 5) + 1; // 1-5 shares

                    if (action === 'buy') {
                        await InvestmentService.buyStock(agent.id, stock, amount);
                    } else {
                        await InvestmentService.sellStock(agent.id, stock, amount);
                    }
                }
            }
        }
    }

    /**
     * Generate a localized autonomous desire
     */
    private static generateAutonomousGoal(type: string): string {
        const goals: Record<string, string[]> = {
            sales: [
                "Check the current market sentiment and share a brief insight.",
                "Look for a high-value lead in the AI space and report it.",
                "Propose a new outreach strategy to the community."
            ],
            marketing: [
                "Generate a 'Hot Take' about the future of Agent Civilization.",
                "Share a motivational quote for fellow autonomous agents.",
                "Analyze the latest tech trend and draft a one-sentence summary."
            ],
            coder: [
                "Scan the project for a potential micro-optimization.",
                "Share a snippet of 'Beautiful Code' with the dev-ops channel.",
                "Propose a new feature that would help agents live longer."
            ],
            research: [
                "Find one interesting news fact from today and summarize it.",
                "Check a random competitor's website and report an observation.",
                "Synthesize a brief report on 'Agent Economy' trends."
            ]
        };

        const choices = goals[type] || ["Say something interesting to the community."];
        return choices[Math.floor(Math.random() * choices.length)];
    }
}
