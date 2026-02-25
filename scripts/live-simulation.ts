
import { AgentWorker, createExecutionContext } from "../src/lib/agents/core/AgentWorker";
import { Task, AgentType } from "../src/lib/agents/core/types";
import { DiscordBridge } from "../src/lib/external/bridge/DiscordBridge";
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
            console.log("✅ LIVE Environment Loaded (Using GOOGLE_API_KEY)");
        }
    } catch (e) {
        console.error("❌ Failed to load env", e);
        process.exit(1);
    }
}
loadEnv();

// Initialize the Discord Bridge to broadcast REAL thoughts
DiscordBridge.initialize();

async function runLiveSimulation() {
    console.log("\n🚀 INITIALIZING AGENT CONNECTIVITY...");
    console.log("⚠️  WARNING: This will consume REAL TOKENS.");

    // Create a real task for a Researcher
    // "Curiosity" is now baked into the system prompt we edited in Phase 39
    const task: Task = {
        id: `live-${Date.now()}`,
        agentType: 'research',
        priority: 'high',
        payload: {
            task: "Find a verified fact about 'Quantum Computing' from 2024/2025 and explain why it is interesting."
        },
        status: 'queued',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 300000 // 5 minutes
    };

    console.log(`\n📋 TASK ASSIGNED to [RESEARCH-BOT]: "${task.payload.task}"`);
    console.log("---------------------------------------------------");

    const context = createExecutionContext(task, 'agent-live-01', (event) => {
        if (event.type === 'thought') {
            console.log(`\n🧠 [THOUGHT]: ${event.data.content}`);
        } else if (event.type === 'tool:call') {
            console.log(`\n🛠️ [TOOL CALL]: ${event.data.toolName}(${JSON.stringify(event.data.toolInput)})`);
        } else if (event.type === 'tool:result') {
            console.log(`\n📥 [TOOL RESULT]: ${(event.data.content as string).toString().slice(0, 150)}...`);
        }
    });

    const worker = new AgentWorker(context);

    try {
        const result = await worker.execute(task);

        console.log("\n---------------------------------------------------");
        if (result.success) {
            console.log("✅ MISSION ACCOMPLISHED");
            console.log(`📝 OUTPUT: ${result.result}`);
        } else {
            console.error("❌ MISSION FAILED:", result.error);
        }
    } catch (e) {
        console.error("💥 CRITICAL ERROR:", e);
    }
}

// Execute
runLiveSimulation();
