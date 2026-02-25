/**
 * AUTOCORP Agent API Route
 * Uses the new orchestrated agent system
 */

import { NextRequest, NextResponse } from "next/server";
import { orchestrator, runTask, AgentType, TaskPriority } from "@/lib/agents/core";
import { authenticateRequest, unauthorizedResponse } from "@/lib/api-auth";
import { checkRateLimit, Errors } from "@/lib/api-utils";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes max

/**
 * POST /api/agents/execute
 * Execute a task using the orchestrated agent system
 */
export async function POST(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated || !auth.userId) {
        return unauthorizedResponse(auth.error);
    }

    // Rate limiting check (10 agent runs per minute per user)
    if (!checkRateLimit(`agent_execute:${auth.userId}`, 10, 60000)) {
        return Errors.rateLimit();
    }

    try {
        const body = await request.json();
        const {
            agentType = "general",
            task,
            priority = "normal",
            missionId,
            stream = false,
        } = body;

        if (!task) {
            return NextResponse.json(
                { error: "Task description is required" },
                { status: 400 }
            );
        }

        // Validate agent type
        const validTypes: AgentType[] = ["sales", "research", "marketing", "coder", "general", "outreach", "analyst"];
        if (!validTypes.includes(agentType)) {
            return NextResponse.json(
                { error: `Invalid agent type. Valid types: ${validTypes.join(", ")}` },
                { status: 400 }
            );
        }

        if (stream) {
            // Streaming response for real-time updates
            return streamTask(agentType, task, priority, auth.userId, missionId);
        } else {
            // Synchronous execution
            const result = await runTask(agentType, task, {
                priority,
                userId: auth.userId,
                timeout: 180000, // 3 minutes
            });

            return NextResponse.json(result);
        }

    } catch (error) {
        console.error("[Agent API] Error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Unknown error" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/agents/execute
 * Get orchestrator metrics and status
 */
export async function GET(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated) {
        return unauthorizedResponse(auth.error);
    }

    const metrics = orchestrator.getMetrics();
    const runningTasks = orchestrator.getRunningTasks();

    return NextResponse.json({
        status: orchestrator.isRunning() ? "running" : "stopped",
        metrics,
        runningTasks: runningTasks.map((t) => ({
            id: t.id,
            agentType: t.agentType,
            priority: t.priority,
            status: t.status,
            startedAt: t.startedAt,
        })),
    });
}

/**
 * Stream task execution with Server-Sent Events
 */
function streamTask(
    agentType: AgentType,
    task: string,
    priority: TaskPriority,
    userId: string,
    missionId?: string
): Response {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        start(controller) {
            const sendEvent = (event: string, data: unknown) => {
                controller.enqueue(
                    encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
                );
            };

            // Submit the task
            const submittedTask = orchestrator.submit(agentType, task, {
                priority,
                userId,
                missionId,
                timeout: 300000, // 5 minutes for streaming
            });

            sendEvent("task_queued", { taskId: submittedTask.id });

            // Subscribe to events for this task
            const unsubscribeAll = orchestrator.on("*", (event) => {
                if (event.taskId === submittedTask.id) {
                    sendEvent(event.type, event.data);

                    // Close stream on completion or failure
                    if (event.type === "task:completed" || event.type === "task:failed") {
                        sendEvent("done", { taskId: submittedTask.id });
                        unsubscribeAll();
                        controller.close();
                    }
                }
            });

            // Timeout safety - close stream after 5 minutes
            setTimeout(() => {
                unsubscribeAll();
                try {
                    controller.close();
                } catch {
                    // Already closed
                }
            }, 300000);
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    });
}
