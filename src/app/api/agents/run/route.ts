import { NextRequest } from "next/server";
import { runAgentTask, AgentEvent } from "@/lib/agents/sales-agent";
import { authenticateRequest, unauthorizedResponse } from "@/lib/api-auth";
import { checkRateLimit, Errors } from "@/lib/api-utils";

export const runtime = "nodejs";
export const maxDuration = 60; // Allow up to 60 seconds for agent execution

/**
 * POST /api/agents/run
 * Runs an agent task and streams results via Server-Sent Events
 * PROTECTED ROUTE - Requires authentication
 */
export async function POST(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated) {
        return unauthorizedResponse(auth.error);
    }

    // Rate limiting check (10 agent runs per minute per user)
    const ip = request.headers.get("x-forwarded-for") || auth.userId || "anonymous";
    if (!checkRateLimit(`agent_run:${ip}`, 10, 60000)) {
        return Errors.rateLimit();
    }

    const { task, agentType = "sales" } = await request.json();

    if (!task) {
        return new Response(JSON.stringify({ error: "Task is required" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
        });
    }

    // Use Google Gemini API Key (free tier)
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        return new Response(
            JSON.stringify({
                error: "GOOGLE_API_KEY not configured. Add it to your .env.local file."
            }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }

    // Validate agent type (must match types in sales-agent.ts)
    const validTypes = ["sales", "research", "marketing", "coder", "general"] as const;
    const type = validTypes.includes(agentType) ? agentType : "sales";

    // Create a TransformStream for SSE
    const encoder = new TextEncoder();
    const stream = new TransformStream();
    const writer = stream.writable.getWriter();

    // Collect agent thoughts for memory storage
    const agentThoughts: string[] = [];

    // Helper to send SSE event and collect thoughts
    const sendEvent = async (event: AgentEvent) => {
        // Collect thoughts and observations for memory
        if (event.type === "thought" || event.type === "observation") {
            agentThoughts.push(`[${event.type.toUpperCase()}] ${event.content}`);
        }

        const data = JSON.stringify({
            ...event,
            timestamp: event.timestamp.toISOString(),
        });
        await writer.write(encoder.encode(`data: ${data}\n\n`));
    };

    // Run the agent in background with user context
    (async () => {
        try {
            await runAgentTask(type, task, apiKey, sendEvent);

            // Store memory after successful completion with user's agent
            if (agentThoughts.length > 0) {
                const memoryContent = `MISSION: ${task}\n\nAGENT THOUGHTS:\n${agentThoughts.slice(0, 5).join("\n")}`;

                // Store via memory API with user context
                await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/memory`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-user-id": auth.userId!, // Pass user ID for memory scoping
                    },
                    body: JSON.stringify({
                        action: "store",
                        userId: auth.userId, // User ownership
                        content: memoryContent,
                        metadata: { type, task, completedAt: new Date().toISOString(), userId: auth.userId }
                    })
                }).catch(console.error);
            }
        } catch (error) {
            await sendEvent({
                type: "error",
                content: error instanceof Error ? error.message : "Unknown error",
                timestamp: new Date(),
            });
        } finally {
            await writer.close();
        }
    })();

    return new Response(stream.readable, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
        },
    });
}

