
import { NextRequest, NextResponse } from 'next/server';
import { nexus } from '@/lib/nexus/NexusService';
import { analytics } from '@/lib/nexus/AnalyticsService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const encoder = new TextEncoder();

    // Create a streaming response
    const stream = new ReadableStream({
        start(controller) {
            // Subscribe to Nexus updates
            const unsubscribe = nexus.subscribe((state) => {
                // Fetch latest analytics
                const history = analytics.getHistory();
                const network = analytics.getNetworkGraph();

                const payload = {
                    ...state,
                    history,
                    network
                };

                const data = `data: ${JSON.stringify(payload)}\n\n`;
                controller.enqueue(encoder.encode(data));
            });

            // Cleanup when client disconnects
            req.signal.addEventListener('abort', () => {
                unsubscribe();
                controller.close();
            });
        }
    });

    return new NextResponse(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
        },
    });
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        nexus.updateState(body);
        return NextResponse.json({ success: true, state: nexus.getState() });
    } catch (e) {
        return NextResponse.json({ success: false, error: "Invalid body" }, { status: 400 });
    }
}
