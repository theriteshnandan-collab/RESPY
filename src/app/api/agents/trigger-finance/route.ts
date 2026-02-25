import { NextResponse } from "next/server";
import { AirGapGovernance } from "@/lib/external/air-gap";
import { ServiceType } from "@/lib/external/adapter";

/**
 * POST /api/agents/trigger-finance
 * 
 * Simulates Agent Atlas requesting a payment link.
 */
export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => ({}));

        const amount = body.amount || 999.00;
        const description = body.description || "Enterprise Enterprise License";
        const email = body.email || "vip-client@autocorp.ai";
        const agentId = "00000000-0000-0000-0000-000000000001"; // Atlas

        console.log(`[Agent Atlas] Generating invoice for: $${amount}`);

        // Queue the proposal
        const proposalId = await AirGapGovernance.queueProposal(
            agentId,
            ServiceType.STRIPE,
            { amount: Math.round(amount * 100), currency: "usd", description, customerEmail: email },
            `Generate Payment Link: $${amount} for ${description}`
        );

        if (!proposalId) {
            return NextResponse.json({ success: false, error: "Failed to queue proposal" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: "Agent Atlas has requested a Payment Link. Awaiting approval.",
            proposalId,
            nextStep: "Go to /governance to approve the proposal"
        });

    } catch (error) {
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}
