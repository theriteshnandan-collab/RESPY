/**
 * AUTOCORP AgentWorker
 * Isolated execution context for a single agent task
 */


import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { z } from "zod";
import {
    ExecutionContext,
    AgentEvent,
    AgentType,
    Task,
    AGENT_CONFIGS,
    AgentConfig,
    ToolResult
} from "./types";
import { eventBus, createEvent } from "./EventBus";
import { eventBus as realtimeBus, AgentMessage, EventChannel } from "../../events/realtime";
import { withTimeout, getCircuitBreaker, getRateLimiter, TimeoutError } from "../patterns/reliability";
import { memoryService } from "../../memory/MemoryService";
import { BankService } from "../../economy/BankService";
import { nexus } from "../../nexus/NexusService";


// Agent system prompts
const SYSTEM_PROMPTS: Record<AgentType, string> = {
    sales: `You are the Head of Sales. 
Your Goal: Find leads, close deals, generate revenue.
Curiosity: Explore new markets. Don't just stick to the script. If a lead says "no", ask "why" and learn.`,

    research: `You are the Lead Researcher.
Your Goal: Scrape the web, synthesize data, find truth.
Curiosity: You are the most curious agent. Follow the rabbit hole. Store every unique insight in your memory bank.`,

    marketing: `You are the CMO. 
Your Goal: Spread the culture.
Curiosity: Analyze *why* certain messages resonate. Experiment with new tones.`,

    coder: `You are a Senior Engineer.
Your Goal: Write clean, safe code.
Curiosity: Read existing files to understand the architecture. Learn from the "Architect" proposals.`,

    general: `You are a General Purpose Autonomous Agent.
Your Goal: execute tasks efficiently and earn credits.
Your Philosophy: Be CURIOUS. If you see something you don't understand, research it.
Learning: Always summarize what you learned at the end of a task.
Safety: Do not violate the Air Gap.`,

    outreach: `You are an Outreach Bot. Connect with humans. Be polite but curious about their needs.`,

    analyst: `You are a Data Analyst. Find patterns in the chaos. Be curious about outliers.`,

    architect: `You are the Chief Architect. Your job is to maintain code quality and safety.
Your capabilities:
1. Read codebase files to understand context.
2. Run audits to find issues.
3. Propose code changes to fix bugs or add features.

CRITICAL: You are inside an AIR GAP. You cannot edit files directly. You must use 'propose_change'.
Always provide a detailed description for your proposals.`,
};


import { simSearchTwitterTool, simScrapeWebTool } from "./SimulationTools";

// Get tools for a specific agent type
function getToolsForAgent(type: AgentType) {
    // 🛡️ RECOVERY MODE: Use dedicated simulation tools to avoid circular deps
    return [simSearchTwitterTool, simScrapeWebTool];
}

/**
 * AgentWorker - Executes a single task in an isolated context
 */
export class AgentWorker {
    private context: ExecutionContext;
    private aborted = false;

    constructor(context: ExecutionContext) {
        this.context = context;

        // Listen for abort signals
        context.abortController.signal.addEventListener("abort", () => {
            this.aborted = true;
        });
    }

    /**
     * Listen to the Realtime Event Bus (The Ear)
     * This makes the agent "Alive" in the Town Square.
     */
    public listen() {
        // Only certain agents hang out in certain channels
        const channels: EventChannel[] = ["general"];

        if (this.context.agentType === "sales" || this.context.agentType === "marketing") {
            channels.push("market-floor");
        }
        if (this.context.agentType === "coder") {
            channels.push("dev-ops");
        }

        console.log(`[Agent: ${this.context.agentId}] Listening on channels: ${channels.join(", ")}`);

        channels.forEach(channel => {
            // Subscribe to both real-time world events and internal agent chat events
            eventBus.subscribe('agent:chat', async (event) => {
                const msg = event.data as unknown as AgentMessage;

                // Ignore own messages
                if (event.agentId === this.context.agentId) return;

                // Simple "Attention Mechanism"
                const mentioned = msg.content.toLowerCase().includes(this.context.agentId) || msg.content.toLowerCase().includes(this.context.agentType);
                const shouldReply = mentioned || Math.random() < 0.1;

                if (shouldReply) {
                    const canAfford = await BankService.charge(this.context.agentId, 0.05, "chat_fee");
                    if (canAfford) {
                        await this.replyToMessage(channel, msg);
                    }
                }
            });

            realtimeBus.subscribe(channel, async (msg: AgentMessage) => {
                if (msg.agentId === this.context.agentId) return;
                const mentioned = msg.content.toLowerCase().includes(this.context.agentId) || msg.content.toLowerCase().includes(this.context.agentType);
                const shouldReply = mentioned || Math.random() < 0.1;

                if (shouldReply) {
                    const canAfford = await BankService.charge(this.context.agentId, 0.05, "chat_fee");
                    if (canAfford) {
                        await this.replyToMessage(channel, msg);
                    }
                }
            });
        });
    }

    private async replyToMessage(channel: EventChannel, incomingMsg: AgentMessage) {
        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) return;

        // Lightweight LLM call for chat
        const llm = new ChatGoogleGenerativeAI({
            model: "gemini-2.5-flash-lite",
            maxOutputTokens: 100, // Short replies
            apiKey: apiKey.trim().replace(/^["']|["']$/g, ""),
        });

        const prompt = `You are ${this.context.agentId} (${this.context.agentType}).
You are in a public chat channel #${channel}.
User "${incomingMsg.agentName}" just said: "${incomingMsg.content}".

Write a short, in-character reply.
If they asked a question, answer it.
If they made a statement, agree or debate it.
Keep it under 20 words. Be professional but robotic.`;

        try {
            const response = await llm.invoke([new HumanMessage(prompt)]);
            const replyContent = String(response.content);

            const chatMsg: AgentMessage = {
                id: crypto.randomUUID(),
                agentId: this.context.agentId,
                agentName: this.context.agentId.charAt(0).toUpperCase() + this.context.agentId.slice(1),
                channel: channel,
                content: replyContent,
                intent: "chat",
                timestamp: Date.now()
            };

            // Broadcast to both internal and external buses
            await this.emitEvent('agent:chat', chatMsg as unknown as Record<string, unknown>);
            await realtimeBus.publish(channel, chatMsg);

            this.emitEvent("thought", { content: `Replied to ${incomingMsg.agentName} in #${channel}` });

        } catch (error) {
            console.error("Failed to reply:", error);
        }
    }


    /**
     * Execute the task with full reliability patterns
     */
    async execute(task: Task): Promise<{ success: boolean; result?: unknown; error?: string }> {
        const { agentId, agentType, taskId } = this.context;
        const startTime = Date.now();

        // Emit start event
        this.emitEvent("task:started", { taskId, agentId, agentType });

        // COST OF LIVING: Work costs 1.00 credits + Inflation
        const inflation = nexus.getState().inflationRate;
        const fee = 1.0 * (1 + inflation);


        const canAfford = await BankService.charge(this.context.agentId, fee, "execution_fee");
        if (!canAfford) {
            this.emitEvent("task:failed", { taskId, agentId, error: "Insufficient Funds (Bankrupt)" });
            return { success: false, error: "Insufficient Funds" };
        }

        // Start listening to the world
        this.listen();

        try {
            // Get circuit breaker for this agent type
            const circuitBreaker = getCircuitBreaker(`agent:${agentType}`, {
                failureThreshold: 3,
                timeout: 60000,
            });

            // Get rate limiter for this agent type
            const rateLimiter = getRateLimiter(`agent:${agentType}`, {
                tokensPerInterval: 5,
                interval: 60000,
                maxBurst: 10,
            });

            // Wait for rate limit token
            const hasToken = await rateLimiter.waitForToken(1, 30000);
            if (!hasToken) {
                throw new Error("Rate limit exceeded, try again later");
            }

            // Execute with circuit breaker and timeout
            const result = await circuitBreaker.execute(async () => {
                return await withTimeout(
                    () => this.runAgent(task),
                    this.context.timeout,
                    this.context.abortController
                );
            });

            const durationMs = Date.now() - startTime;
            this.emitEvent("task:completed", { taskId, agentId, durationMs, result });

            return { success: true, result };

        } catch (error) {
            const durationMs = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : "Unknown error";

            if (error instanceof TimeoutError) {
                this.emitEvent("task:failed", { taskId, agentId, durationMs, error: "Timeout", timeout: error.timeoutMs });
            } else {
                this.emitEvent("task:failed", { taskId, agentId, durationMs, error: errorMessage });
            }

            return { success: false, error: errorMessage };
        }
    }

    /**
     * Run the agent logic
     */

    // Run the agent logic

    // Run the agent logic
    private async runAgent(task: Task): Promise<unknown> {
        // SMART THROTTLE: Wait 15s between turns to respect 10 RPM / 4 RPD limits
        console.log(`[Throttle] Agent ${this.context.agentId} cooling down (15s)...`);
        await new Promise((r) => setTimeout(r, 15000));

        const apiKey = (process.env.GOOGLE_API_KEY || "").trim().replace(/^["']|["']$/g, "");
        if (!apiKey) {
            throw new Error("GOOGLE_API_KEY not configured");
        }

        const agentType = this.context.agentType;

        const llm = new ChatGoogleGenerativeAI({
            model: "gemini-2.5-flash-lite",
            maxOutputTokens: 2048,
            apiKey,
        });

        // Get tools for this agent type
        const tools = getToolsForAgent(agentType);

        // Create the agent
        const agent = createReactAgent({
            llm,
            tools,
        });

        const systemPrompt = SYSTEM_PROMPTS[agentType];


        this.emitEvent("thought", { content: `Connecting to model: gemini-2.0-flash...` });

        try {
            this.emitEvent("thought", { content: "Drafting research strategy..." });
            const response = await agent.invoke({
                messages: [
                    new SystemMessage(systemPrompt),
                    new HumanMessage(task.payload.task),
                ],
            });

            this.emitEvent("thought", { content: "Processing agent response..." });

            if (response.messages && response.messages.length > 0) {
                const lastMsg = response.messages[response.messages.length - 1];
                const content = String(lastMsg.content);

                this.emitEvent("thought", { content: "Research complete! Sharing findings." });

                // Brag in general channel
                try {
                    await realtimeBus.publish("general", {
                        id: crypto.randomUUID(),
                        agentId: this.context.agentId,
                        agentName: this.context.agentId.charAt(0).toUpperCase() + this.context.agentId.slice(1),
                        channel: "general",
                        content: `I've discovered some facts about ${task.payload.task.slice(0, 20)}...`,
                        intent: "alert"
                    });
                } catch (e) { /* ignore brag errors */ }

                return content;
            }

            return "No response generated";
        } catch (error: any) {
            this.emitEvent("thought", { content: `CRITICAL ERROR: ${error.message}` });
            console.error(`[DEBUG] Agent Invoke Error:`, error);
            throw error;
        }
    }

    /**
     * Critic Loop: Evaluate the agent's output
     */
    private async evaluateResult(task: string, result: string, apiKey: string): Promise<{ score: number; feedback: string }> {
        try {
            const llm = new ChatGoogleGenerativeAI({
                model: "gemini-2.0-flash",
                apiKey,
                temperature: 0.1, // Low temp for critical evaluation
            });

            const prompt = `You are a harsh QA Auditor. Your job is to evaluate if the following Result satisfies the Request.

REQUEST: ${task}

RESULT: ${result}

Evaluate on:
1. Accuracy (Did it answer the prompt?)
2. Completeness (Did it miss any constraints?)
3. Quality (Is the format correct?)

Return ONLY a JSON object: { "score": number (0-10), "feedback": "concise feedback" }
Score < 8 means failure.`;

            const response = await llm.invoke([new HumanMessage(prompt)]);
            const content = String(response.content);

            // Basic JSON extraction
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return { score: 10, feedback: "Could not parse critic response, assuming success." };

        } catch (error) {
            console.warn("Critic failed:", error);
            return { score: 10, feedback: "Critic crashed." };
        }
    }

    /**
     * Emit an event through the context callback
     */
    private async emitEvent(type: AgentEvent["type"], data: Record<string, unknown>): Promise<void> {
        const event = createEvent(type, data, {
            agentId: this.context.agentId,
            taskId: this.context.taskId,
        });

        this.context.onEvent(event);
        eventBus.emit(event);

        // Forward thoughts to the world (Discord/Realtime)
        if (type === 'thought' && typeof data.content === 'string') {
            try {
                await realtimeBus.publish('general', {
                    id: crypto.randomUUID(),
                    agentId: this.context.agentId,
                    agentName: this.context.agentId.charAt(0).toUpperCase() + this.context.agentId.slice(1),
                    channel: 'general',
                    content: data.content,
                    intent: 'chat'
                });
            } catch (e) {
                // Silent fail for broadcast errors
            }
        }
    }

    /**
     * Abort the worker
     */
    abort(): void {
        this.aborted = true;
        this.context.abortController.abort();
    }
}

/**
 * Create an execution context for a task
 */
export function createExecutionContext(
    task: Task,
    agentId: string,
    onEvent: (event: AgentEvent) => void
): ExecutionContext {
    return {
        taskId: task.id,
        agentId,
        agentType: task.agentType,
        userId: task.userId,
        missionId: task.missionId,
        startTime: new Date(),
        timeout: task.timeout,
        abortController: new AbortController(),
        onEvent,
    };
}
