import { NextResponse } from "next/server";
import { AirGapGovernance } from "@/lib/external/air-gap";
import { ServiceFactory } from "@/lib/external/factory";
import { ServiceType } from "@/lib/external/adapter";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
    try {
        const { proposalId, action } = await req.json();

        if (!proposalId || !action) {
            return NextResponse.json({ error: "Missing proposalId or action" }, { status: 400 });
        }

        // Verify Auth (Only Admins/User can approve)
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        // DEV BYPASS: Allow if simulated (user might be null in local dev simulation)
        const isDev = process.env.NODE_ENV === "development";
        if (!isDev && !user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (action === "approve") {
            const success = await AirGapGovernance.approveProposal(proposalId);
            if (!success) {
                return NextResponse.json({ error: "Failed to update db" }, { status: 500 });
            }

            // ACTUALLY EXECUTE THE ACTION HERE
            // In a real system, this might be a separate async worker.
            // For now, we execute immediately.

            // 1. Fetch the proposal to get details
            const { data: proposal } = await supabase
                .from("external_proposals")
                .select("*")
                .eq("id", proposalId)
                .single();

            if (proposal) {
                // 2. Init Adapter (Real or Mock based on ENV)
                // Dynamically resolved by Factory
                const adapter = ServiceFactory.getAdapter(proposal.service_type as ServiceType);
                await adapter.connect();

                let resourceId = "";
                try {
                    resourceId = await adapter.send(proposal.payload);
                } catch (err: any) {
                    console.error("Execution Failed:", err);
                    // Mark as failed instead of executed
                    await supabase
                        .from("external_proposals")
                        .update({
                            status: "failed",
                            error_log: err.message
                        })
                        .eq("id", proposalId);
                    return NextResponse.json({ error: "Execution failed: " + err.message }, { status: 500 });
                }

                // 3. Mark as Executed
                await supabase
                    .from("external_proposals")
                    .update({
                        status: "executed",
                        external_resource_id: resourceId
                    })
                    .eq("id", proposalId);

                return NextResponse.json({ success: true, resourceId });
            }
        }
        else if (action === "reject") {
            await AirGapGovernance.rejectProposal(proposalId);
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    } catch (error) {
        console.error("Governance API Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
