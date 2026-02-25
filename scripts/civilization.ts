
import { AgentWorker, createExecutionContext } from "../src/lib/agents/core/AgentWorker";
import { Task, AgentType } from "../src/lib/agents/core/types";
import { DiscordBridge } from "../src/lib/external/bridge/DiscordBridge";
import { nexus } from "../src/lib/nexus/NexusService";
import { BankService } from "../src/lib/economy/BankService";
import { eventBus } from "../src/lib/agents/core/EventBus";
import fs from "fs";
import path from "path";

// 1. Load Environment
function loadEnv() {
    try {
        const envPath = path.resolve(".env.local");
        if (fs.existsSync(envPath)) {
            const content = fs.readFileSync(envPath, "utf-8");
            content.split("\n").forEach(line => {
                const match = line.match(/^([^=]+)=(.*)$/);
                if (match) process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "");
            });
        }
    } catch (e) { console.error("❌ Env load failed"); }
}
loadEnv();

// 2. Initialize Infrastructure
DiscordBridge.initialize();

// 3. The Founders (Roster)
const ROSTER = [
    { id: 'test-nexus-arch-01', type: 'architect', name: 'Nexus' },
    { id: 'test-scout-research-01', type: 'research', name: 'Scout' },
    { id: 'test-rainmaker-sales-01', type: 'sales', name: 'Atlas' },
    { id: 'test-builder-dev-01', type: 'coder', name: 'Neo' }
] as const;

// Global State
let activeWorkers: Map<string, AgentWorker> = new Map();
let availableAgents = new Set(ROSTER.map(a => a.id));

// 4. Task Generator (The Needs of the World)
function generateTaskForAgent(agentId: string, type: AgentType): Task | null {
    const taskId = `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Architect: Updates logs
    if (type === 'architect') {
        return {
            id: taskId,
            agentType: type,
            priority: 'normal',
            payload: { task: "Review system logs and propose one improvement for the civilization." },
            status: 'queued', createdAt: new Date(), retryCount: 0, maxRetries: 1, timeout: 60000
        };
    }

    // Researcher: Finds info
    if (type === 'research') {
        const topics = ['AI Agents', 'Quantum Computing', 'SpaceX', 'Fusion Energy'];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        return {
            id: taskId,
            agentType: type,
            priority: 'high',
            payload: { task: `Find one recent verified fact about ${topic}.` },
            status: 'queued', createdAt: new Date(), retryCount: 0, maxRetries: 1, timeout: 120000
        };
    }

    // Sales: Sells info (often triggered by Research completion in a real system)
    if (type === 'sales') {
        return {
            id: taskId,
            agentType: type,
            priority: 'normal',
            payload: { task: "Draft a 1-sentence sales pitch for our Data Services." },
            status: 'queued', createdAt: new Date(), retryCount: 0, maxRetries: 1, timeout: 60000
        };
    }

    // Coder: writes checks
    if (type === 'coder') {
        return {
            id: taskId,
            agentType: type,
            priority: 'low',
            payload: { task: "Write a console.log statement to verify system integrity." },
            status: 'queued', createdAt: new Date(), retryCount: 0, maxRetries: 1, timeout: 60000
        };
    }

    return null;
}

// 5. The Eternal Loop
async function gameLoop() {
    console.log(`\n🌍 CIVILIZATION TICK [${new Date().toISOString()}]`);
    console.log(`Summary: ${nexus.getState().totalWealth.toFixed(2)} Credits | ${availableAgents.size} Agents Idle`);

    // Assign Tasks to Idle Agents
    for (const agent of ROSTER) {
        if (availableAgents.has(agent.id)) {
            // 20% Chance to Spawn Task per Tick if Idle
            if (Math.random() < 0.2) {
                const task = generateTaskForAgent(agent.id, agent.type);
                if (task) {
                    console.log(`👉 ASSIGNING [${agent.name}]: ${task.payload.task}`);
                    availableAgents.delete(agent.id); // Mark busy

                    // Spawn Worker
                    const context = createExecutionContext(task, agent.id, (event) => {
                        // Forward events to Nexus?
                    });

                    const worker = new AgentWorker(context);
                    worker.listen(); // Join Chat
                    activeWorkers.set(agent.id, worker);

                    // Execute Async (Fire & Forget)
                    worker.execute(task).then(async (result) => {
                        console.log(`✅ [${agent.name}] FINISHED`);

                        // Pay/Charge
                        if (result.success) {
                            await BankService.transfer("system-treasury", agent.id, 10, "mission_reward");

                            // Emit success to chat
                            await (worker as any).emitEvent('agent:chat', {
                                id: crypto.randomUUID(),
                                agentId: agent.id,
                                agentName: agent.name,
                                channel: 'general',
                                content: `Mission Complete: ${(result.result as string).slice(0, 50)}...`,
                                intent: 'chat'
                            });

                        } else {
                            console.log(`❌ [${agent.name}] FAILED: ${result.error}`);
                        }

                        // Cleanup & Return to Pool
                        activeWorkers.delete(agent.id);
                        availableAgents.add(agent.id);
                        nexus.updateTaskCount(1);
                    });
                }
            }
        }
    }
}

// 6. Genesis
console.log("🌟 GENESIS: Starting AutoCorp Civilization Engine");
console.log("Mode: Eternal Loop (10s Tick)");

// Register Founders
ROSTER.forEach(agent => {
    nexus.registerAgent(agent);
    console.log(`✨ Spawned: ${agent.name} [${agent.type.toUpperCase()}]`);
});

// Start Tick
setInterval(gameLoop, 10000);

// Initial Kick
gameLoop();
