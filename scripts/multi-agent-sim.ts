
import { AgentWorker, createExecutionContext } from "../src/lib/agents/core/AgentWorker";
import { Task, AgentType } from "../src/lib/agents/core/types";
import { DiscordBridge } from "../src/lib/external/bridge/DiscordBridge";
import { eventBus } from "../src/lib/agents/core/EventBus";
import fs from "fs";
import path from "path";

// 1. Load Real Environment Variables
function loadEnv() {
    try {
        const envPath = path.resolve(".env.local");
        if (fs.existsSync(envPath)) {
            const content = fs.readFileSync(envPath, "utf-8");
            content.split("\n").forEach(line => {
                const match = line.match(/^([^=]+)=(.*)$/);
                if (match) process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "");
            });
            console.log("✅ LIVE Environment Loaded");
        }
    } catch (e) {
        console.error("❌ Failed to load env", e);
        process.exit(1);
    }
}
loadEnv();

// Initialize the Discord Bridge
DiscordBridge.initialize();

async function runMultiAgentSim() {
    console.log("\n🚀 INITIALIZING MULTI-AGENT SWARM...");

    // Create Researcher Agent
    const researchTask: Task = {
        id: `research-${Date.now()}`,
        agentType: 'research',
        priority: 'high',
        payload: {
            task: "Find a breaking news fact about 'OpenAI's O3 model' from 2025."
        },
        status: 'queued',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 300000
    };

    const researchContext = createExecutionContext(researchTask, 'test-researcher-01', (event) => {
        if (event.type === 'thought') console.log(`\n🧠 [RESEARCHER]: ${event.data.content}`);
    });
    const researcher = new AgentWorker(researchContext);

    // Create Sales Agent (Listener)
    const salesTask: Task = {
        id: `sales-${Date.now()}`,
        agentType: 'sales',
        priority: 'normal',
        payload: {
            task: "Wait for research findings and comment on how we can sell this to enterprise clients."
        },
        status: 'queued',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 300000
    };

    const salesContext = createExecutionContext(salesTask, 'test-sales-01', (event) => {
        if (event.type === 'thought') console.log(`\n🧠 [SALES]: ${event.data.content}`);
    });
    const salesBot = new AgentWorker(salesContext);

    // Both bots start listening to the Town Square
    researcher.listen();
    salesBot.listen();

    console.log("📡 Swarm is listening...");

    // Start Researcher
    try {
        console.log("\n📋 MISSION: Researching OpenAI O3...");
        const result = await researcher.execute(researchTask);

        if (result.success) {
            console.log("\n✅ RESEARCH COMPLETE");
            // Manually trigger a chat message from researcher to start the conversation
            await (researcher as any).emitEvent('agent:chat', {
                id: `msg-${Date.now()}`,
                agentId: 'test-researcher-01',
                agentName: 'Researcher',
                channel: 'general',
                content: `I just finished my research: ${result.result}`,
                intent: 'chat'
            });
        }
    } catch (e) {
        console.error("💥 Simulation Error:", e);
    }

    // Keep alive for a bit to allow for chatter
    console.log("\n⏳ Waiting 60s for agent discussion...");
    await new Promise(r => setTimeout(r, 60000));
}

runMultiAgentSim();
