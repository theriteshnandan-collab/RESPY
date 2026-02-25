
import { NextResponse } from 'next/server';
import { ProposalService } from '@/lib/architect/ProposalService';

export async function GET() {
    try {
        const { data: proposals, error } = await ProposalService.getPendingProposals();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ proposals });
    } catch (e) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
