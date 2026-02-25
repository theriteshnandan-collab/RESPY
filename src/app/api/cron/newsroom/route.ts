import { NextResponse } from "next/server";
import { runNewsAgent } from "@/lib/agents/news-agent";

/**
 * POST /api/cron/newsroom
 * 
 * Triggers the News Agent (Mercury) to research and draft content.
 * Can be called by:
 * - Manual trigger (for testing)
 * - Vercel Cron Jobs (for production automation)
 * - External schedulers (e.g., GitHub Actions)
 * 
 * Security: In production, add a CRON_SECRET check.
 */
export async function POST(req: Request) {
    try {
        // Optional: Verify cron secret for security
        const authHeader = req.headers.get("authorization");
        const cronSecret = process.env.CRON_SECRET;

        if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
            // In dev mode, allow without secret
            if (process.env.NODE_ENV === "production") {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }
        }

        console.log("[Newsroom Cron] 🌅 Waking up Mercury...");

        const result = await runNewsAgent();

        if (!result.success) {
            console.error("[Newsroom Cron] ❌ Failed:", result.error);
            return NextResponse.json({
                success: false,
                error: result.error
            }, { status: 500 });
        }

        console.log("[Newsroom Cron] ✅ Mercury completed task");

        return NextResponse.json({
            success: true,
            message: "News Agent completed research cycle",
            topic: result.topic,
            proposalId: result.proposalId,
            nextStep: "Check /governance for pending tweet approval"
        });

    } catch (error) {
        console.error("[Newsroom Cron] ❌ Exception:", error);
        return NextResponse.json({
            success: false,
            error: String(error)
        }, { status: 500 });
    }
}

// Also support GET for easy browser testing
export async function GET() {
    return NextResponse.json({
        message: "Newsroom Cron endpoint. Use POST to trigger.",
        hint: "curl -X POST http://localhost:3001/api/cron/newsroom"
    });
}
