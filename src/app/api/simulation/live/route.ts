
import { NextResponse } from 'next/server';
import { AgentWorker, createExecutionContext } from '@/lib/agents/core/AgentWorker';
import { Task } from '@/lib/agents/core/types';
import { DiscordBridge } from '@/lib/external/bridge/DiscordBridge';

// Force dynamic to prevent caching
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    console.log("🚀 STARTING LIVE SIMULATION (API)");

    // Initialize Bridge
    DiscordBridge.initialize();

    // Create a real task
    const task: Task = {
        id: `live-api-${Date.now()}`,
        agentType: 'research',
        priority: 'high',
        payload: {
            task: "Find a verified fact about 'Quantum Computing' from 2024/2025 and explain why it is interesting. Be brief."
        },
        status: 'queued',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 120000 // 2 minutes
    };

    const logs: string[] = [];

    // Custom logger to capture output for the response
    const log = (msg: string) => {
        console.log(msg);
        logs.push(msg);
    };

    const context = createExecutionContext(task, 'research-bot-live', (event) => {
        if (event.type === 'thought') {
            log(`🧠 [THOUGHT]: ${event.data.content}`);
        }
        if (event.type === 'tool:call') {
            log(`🛠️  [TOOL]: ${event.data.toolName} -> ${JSON.stringify(event.data.input)}`);
        }
        if (event.type === 'tool:result') {
            log(`✅ [RESULT]: ${(JSON.stringify(event.data.output) || '').substring(0, 100)}...`);
        }
    });

    try {
        const worker = new AgentWorker(context);
        const result = await worker.execute(task);

        if (result.success) {
            log("✅ MISSION ACCOMPLISHED");
            log(`📝 OUTPUT: ${result.result}`);
            return NextResponse.json({ success: true, logs, result: result.result });
        } else {
            log(`❌ MISSION FAILED: ${result.error}`);
            return NextResponse.json({ success: false, logs, error: result.error }, { status: 500 });
        }
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, error: String(e) }, { status: 500 });
    }
}
