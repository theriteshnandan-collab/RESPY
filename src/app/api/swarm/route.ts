import { NextRequest, NextResponse } from "next/server";
import { swarmController } from "@/lib/swarm/SwarmController";
import { authenticateRequest, unauthorizedResponse } from "@/lib/api-auth";
import { checkRateLimit, Errors } from "@/lib/api-utils";

/**
 * POST /api/swarm
 * Swarm control operations: metrics, spawn, terminate, autoscale
 * PROTECTED ROUTE - Requires authentication
 */
export async function POST(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated) {
        return unauthorizedResponse(auth.error);
    }

    // Rate limiting (20 swarm ops per minute)
    if (!checkRateLimit(`swarm:${auth.userId}`, 20, 60000)) {
        return Errors.rateLimit();
    }

    try {
        const body = await request.json();
        const { action, type, workerId } = body;

        switch (action) {
            case "metrics": {
                const metrics = await swarmController.getMetrics();
                return NextResponse.json({ success: true, metrics });
            }

            case "spawn": {
                if (!type) {
                    return NextResponse.json({ error: "type required" }, { status: 400 });
                }
                const worker = await swarmController.spawnWorker(type);
                return NextResponse.json({ success: !!worker, worker });
            }

            case "terminate": {
                if (!workerId) {
                    return NextResponse.json({ error: "workerId required" }, { status: 400 });
                }
                const terminated = await swarmController.terminateWorker(workerId);
                return NextResponse.json({ success: terminated });
            }

            case "autoscale": {
                const result = await swarmController.autoScale();
                return NextResponse.json({ success: true, result });
            }

            default:
                return NextResponse.json({ error: "Invalid action" }, { status: 400 });
        }
    } catch (error) {
        console.error("Swarm API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

