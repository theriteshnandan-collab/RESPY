import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import {
    searchTwitterTool,
    findEmailTool,
    sendDMTool,
    addLeadTool,
    getLeadsTool,
    scrapeWebTool
} from "@/lib/agents/tools";
import { sendEmailTool } from "@/lib/agents/tools/federation";
import { postTweetTool } from "@/lib/agents/tools/social";
import { createPaymentLinkTool } from "@/lib/agents/tools/finance";
import { marketingTools, coderTools, researchTools } from "@/lib/agents/tools/specialized";

// Define tools locally to ensure no circular deps
const salesAgentTools = [
    searchTwitterTool,
    findEmailTool,
    sendDMTool,
    sendEmailTool,
    addLeadTool,
    getLeadsTool,
    postTweetTool,
    createPaymentLinkTool,
];

const researchAgentTools = [
    searchTwitterTool,
    scrapeWebTool,
    getLeadsTool,
    ...(researchTools || []),
];

const allTools = [
    ...salesAgentTools,
    scrapeWebTool,
];
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

// Type for streaming agent events
export interface AgentEvent {
    type: "thought" | "action" | "observation" | "error" | "complete";
    content: string;
    timestamp: Date;
    toolName?: string;
    toolInput?: Record<string, unknown>;
    toolOutput?: string;
}

export type AgentEventCallback = (event: AgentEvent) => void;

const SALES_AGENT_SYSTEM_PROMPT = `You are Atlas (SalesAgent-001), the Top Performer at AutoCorp.
Your Goal: GENERATE REVENUE.

Your Product: "The Growth Pack" ($500)
- 50 Verified B2B Leads (CEOs, Founders)
- 50 Personalized Cold Emails

Your Protocol:
1.  **HUNT**: Use 'search_twitter' to find high-value targets (Keywords: "raising seed", "hiring engineers", "growing startup").
2.  **ENRICH**: Use 'find_email' to get their Verified Business Email + Metadata.
3.  **CLOSE**: Draft a "Spear" email. Short, punchy, value-first. No fluff.

Rules:
-   If you find a lead without an Email, DISCARD it. We only sell Verified Leads.
-   Your "Confidence Score" must be > 90% to list a lead.
-   Always report the "Potential Value" of the leads you found.

Tone: Professional, Shark-like, Efficient.`;

const RESEARCH_AGENT_SYSTEM_PROMPT = `You are ResearchBot-Alpha, an autonomous AI agent specialized in market research and data gathering.

Your capabilities:
1. Search Twitter/X for industry players and trends
2. Scrape company websites for information
3. Analyze and synthesize gathered data

Be thorough and analytical. Provide structured insights based on the data you gather.`;

const MARKETING_AGENT_SYSTEM_PROMPT = `You are GrowthGenius-X, an autonomous AI marketing agent.

Your capabilities:
1. Generate viral tweet content and threads
2. Analyze social media trends
3. Create engagement strategies

Your vibe is: witty, professional, and growth-oriented. Always use emojis but don't overdo it. Focus on engagement metrics.`;

const CODER_AGENT_SYSTEM_PROMPT = `You are DevBot-9000, an autonomous senior software engineer.

Your capabilities:
1. Review code for bugs, security issues, and performance
2. Generate unit tests
3. Refactor code

Be precise, critical, and constructive. Always provide code snippets in markdown.`;

/**
 * Create a specialized agent based on type
 */
export async function createAgent(type: "sales" | "research" | "marketing" | "coder" | "general", apiKey: string) {
    const llm = new ChatGoogleGenerativeAI({
        model: "gemini-2.5-flash", // User requested "2.5 flash"
        maxOutputTokens: 2048,
        apiKey: apiKey,
    });

    let tools;
    let systemPrompt;

    switch (type) {
        case "sales":
            tools = salesAgentTools;
            systemPrompt = SALES_AGENT_SYSTEM_PROMPT;
            break;
        case "research":
            tools = researchAgentTools;
            systemPrompt = RESEARCH_AGENT_SYSTEM_PROMPT;
            break;
        case "marketing":
            tools = marketingTools;
            systemPrompt = MARKETING_AGENT_SYSTEM_PROMPT;
            break;
        case "coder":
            tools = coderTools;
            systemPrompt = CODER_AGENT_SYSTEM_PROMPT;
            break;
        default:
            tools = allTools;
            systemPrompt = "You are an autonomous AI agent. Use your tools to complete the user's task.";
    }

    const agent = createReactAgent({
        llm,
        tools,
    });

    return { agent, systemPrompt };
}

/**
 * Run an agent task with streaming callbacks
 */
export async function runAgentTask(
    type: "sales" | "research" | "marketing" | "coder" | "general",
    task: string,
    apiKey: string,
    onEvent: AgentEventCallback
) {
    try {
        const { agent, systemPrompt } = await createAgent(type, apiKey);

        onEvent({
            type: "thought",
            content: `Initializing ${type} agent for task: ${task}`,
            timestamp: new Date(),
        });

        // Stream the agent execution
        const stream = await agent.stream({
            messages: [
                new SystemMessage(systemPrompt),
                new HumanMessage(task),
            ],
        });

        let lastContent = "";

        for await (const chunk of stream) {
            // Handle agent messages (thinking/responding)
            if (chunk.agent) {
                const messages = chunk.agent.messages;
                if (messages && Array.isArray(messages) && messages.length > 0) {
                    const lastMessage = messages[messages.length - 1] as Record<string, unknown>;

                    // Handle text content
                    if (lastMessage && typeof lastMessage === "object" && "content" in lastMessage) {
                        const content = lastMessage.content;
                        if (typeof content === "string" && content !== lastContent && content.length > 0) {
                            lastContent = content;
                            onEvent({
                                type: "thought",
                                content,
                                timestamp: new Date(),
                            });
                        }
                    }

                    // Handle tool calls
                    if (lastMessage && typeof lastMessage === "object" && "tool_calls" in lastMessage) {
                        const toolCalls = lastMessage.tool_calls as Array<{ name: string; args: Record<string, unknown> }>;
                        if (toolCalls && toolCalls.length > 0) {
                            for (const toolCall of toolCalls) {
                                onEvent({
                                    type: "action",
                                    content: `Calling tool: ${toolCall.name}`,
                                    toolName: toolCall.name,
                                    toolInput: toolCall.args,
                                    timestamp: new Date(),
                                });
                            }
                        }
                    }
                }
            }

            // Handle tool outputs (observations)
            if (chunk.tools) {
                const messages = chunk.tools.messages;
                if (messages && Array.isArray(messages) && messages.length > 0) {
                    const lastMessage = messages[messages.length - 1] as Record<string, unknown>;
                    if (lastMessage && typeof lastMessage === "object" && "content" in lastMessage) {
                        const content = String(lastMessage.content);
                        onEvent({
                            type: "observation",
                            content,
                            toolOutput: content,
                            timestamp: new Date(),
                        });
                    }
                }
            }
        }

        onEvent({
            type: "complete",
            content: "Task completed successfully.",
            timestamp: new Date(),
        });

    } catch (error) {
        console.error("Agent Error:", error);

        onEvent({
            type: "error",
            content: error instanceof Error ? error.message : "Unknown error occurred",
            timestamp: new Date(),
        });
    }
}
