import { createClient } from "../supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { ServiceType, ExternalServicePayload } from "./adapter";

export interface Proposal {
    id: string;
    agentId: string;
    serviceType: ServiceType;
    payload: ExternalServicePayload;
    status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
    description?: string;
    createdAt: string;
}

export class AirGapGovernance {
    private static getAdminClient() {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        return createSupabaseClient(url, key, {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
            }
        });
    }

    /**
     * Queue a proposal for human review.
     * @returns The Proposal ID
     */
    static async queueProposal(
        agentId: string,
        serviceType: ServiceType,
        payload: ExternalServicePayload,
        description: string
    ): Promise<string | null> {
        // Use Admin Client to bypass RLS (since Agents are system entities)
        const supabase = AirGapGovernance.getAdminClient();

        const { data, error } = await supabase
            .from("external_proposals")
            .insert({
                agent_id: agentId,
                service_type: serviceType,
                payload: payload,
                description: description,
                status: "pending"
            })
            .select("id")
            .single();

        if (error) {
            console.error("[AirGap] Failed to queue proposal:", error);
            return null;
        }

        return data.id;
    }

    /**
     * Fetch pending proposals (Server-side only)
     */
    static async getPendingProposals(): Promise<Proposal[]> {
        const supabase = await createClient();
        const { data } = await supabase
            .from("external_proposals")
            .select("*")
            .eq("status", "pending")
            .order("created_at", { ascending: false });

        if (!data) return [];

        return data.map(row => ({
            id: row.id,
            agentId: row.agent_id,
            serviceType: row.service_type as ServiceType,
            payload: row.payload,
            status: row.status,
            description: row.description,
            createdAt: row.created_at
        }));
    }

    /**
     * Mark a proposal as approved (ready for execution)
     */
    static async approveProposal(proposalId: string): Promise<boolean> {
        const supabase = await createClient();
        const { error } = await supabase
            .from("external_proposals")
            .update({ status: "approved" })
            .eq("id", proposalId);

        return !error;
    }

    /**
     * Reject a proposal
     */
    static async rejectProposal(proposalId: string): Promise<boolean> {
        const supabase = await createClient();
        const { error } = await supabase
            .from("external_proposals")
            .update({ status: "rejected" })
            .eq("id", proposalId);

        return !error;
    }
}
