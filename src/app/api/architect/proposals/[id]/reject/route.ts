
import { NextResponse } from 'next/server';
import { ProposalService } from '@/lib/architect/ProposalService';

export async function POST(req: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;

        // 1. Update Status
        const { data: updated, error } = await ProposalService.updateStatus(id, 'rejected');

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, proposal: updated });
    } catch (e) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
