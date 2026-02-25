import { NextResponse } from "next/server";
import { AirGapGovernance } from "@/lib/external/air-gap";
import { ServiceType } from "@/lib/external/adapter";

export async function GET() {
    try {
        // Create a dummy proposal
        const id = await AirGapGovernance.queueProposal(
            "00000000-0000-0000-0000-000000000000", // System Agent
            ServiceType.EMAIL,
            { to: "investor@sequoia.com", subject: "Series A Pitch", body: "We are ready." },
            "Sending Series A Pitch Deck to Sequoia"
        );

        if (!id) {
            return NextResponse.json({ error: "Failed to queue" }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: "Proposal Queued. Go to /governance to approve.",
            proposalId: id
        });

    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
