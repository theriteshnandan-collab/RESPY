import { NextResponse } from "next/server";
import { Heartbeat } from "@/lib/agents/core/Heartbeat";

/**
 * POST /api/cron/pulse
 * 
 * The global heartbeat of AUTOCORP.
 * Wakes up agents and gives them autonomous desires.
 * Runs on a schedule or via manual trigger.
 */
export async function POST(req: Request) {
    try {
        // Run the pulse asynchronously so we don't timeout the cron
        Heartbeat.pulse();

        return NextResponse.json({
            success: true,
            message: "Heartbeat pulse sent",
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error("[Pulse API] Error:", error);
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}

// Support GET for easy manual testing in browser
export async function GET(req: Request) {
    return POST(req);
}
