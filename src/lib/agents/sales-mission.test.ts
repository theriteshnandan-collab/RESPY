
import { runAgentTask } from './sales-agent';
import { config } from 'dotenv';
import path from 'path';

// Load environment variables from project root
config({ path: path.resolve(process.cwd(), '.env.local') });

const API_KEY = process.env.GOOGLE_API_KEY || "dummy-key";

async function main() {
    console.log("🚀 STARTING SALES MISSION: OPERATION GROWTH PACK");
    console.log("-----------------------------------------------");

    const task = `
    Find 5 high-value leads for a "Crypto Security Audit" service.
    
    Target:
    - Founders of DeFi / Web3 startups.
    - Must have "Verified" emails.
    
    Output:
    - A table of 5 leads (Name, Company, Email).
    - Draft one "Cold Email" for the top lead pitching our audit service.
    `;

    await runAgentTask("sales", task, API_KEY, (event: any) => {
        const timestamp = new Date().toLocaleTimeString();

        if (event.type === 'thought') {
            console.log(`🧠 [THOUGHT ${timestamp}]: ${event.content}`);
        } else if (event.type === 'action') {
            console.log(`⚡ [ACTION ${timestamp}]: Calling ${event.toolName}(${JSON.stringify(event.toolInput)})`);
        } else if (event.type === 'observation') {
            // Truncate long JSON outputs for readability
            const content = event.content.length > 200 ? event.content.slice(0, 200) + "..." : event.content;
            console.log(`👀 [RESULT ${timestamp}]: ${content}`);
        } else if (event.type === 'error') {
            console.error(`❌ [ERROR ${timestamp}]: ${event.content}`);
        } else if (event.type === 'complete') {
            console.log(`✅ [COMPLETE ${timestamp}]: Mission Accomplished.`);
        }
    });
}

main().catch(console.error);
