import { createSystemClient } from "../supabase/system";

export interface Proposal {
    id: string;
    agent_id: string | null;
    title: string;
    description: string | null;
    target_file: string;
    diff: string;
    status: 'draft' | 'pending' | 'approved' | 'rejected' | 'merged';
    created_at: string;
    updated_at: string;
}

export class ProposalService {
    /**
     * Create a new code proposal
     */
    static async createProposal(proposal: Partial<Proposal>) {
        const supabase = createSystemClient();
        // @ts-ignore - 'code_proposals' not in types yet
        return await supabase.from('code_proposals').insert(proposal).select().single();
    }

    /**
     * Get all pending proposals for review
     */
    static async getPendingProposals() {
        const supabase = createSystemClient();
        // @ts-ignore
        return await supabase.from('code_proposals').select('*').eq('status', 'pending');
    }

    /**
     * Update proposal status (e.g. Approve/Reject)
     */
    static async updateStatus(id: string, status: string) {
        const supabase = createSystemClient();
        // @ts-ignore
        return await supabase.from('code_proposals').update({ status }).eq('id', id).select().single();
    }

    /**
     * Get proposal by ID
     */
    static async getById(id: string) {
        const supabase = createSystemClient();
        // @ts-ignore
        return await supabase.from('code_proposals').select('*').eq('id', id).single();
    }
}
