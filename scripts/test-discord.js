
const fs = require('fs');
const path = require('path');

async function testDiscord() {
    console.log("🚀 Testing Discord Webhooks...");

    // Load env
    const envPath = path.resolve(".env.local");
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, "utf-8");
        content.split("\n").forEach(line => {
            const match = line.match(/^([^=]+)=(.*)$/);
            if (match) process.env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "");
        });
    }

    const channels = ['GENERAL', 'MARKET', 'DEV'];

    for (const ch of channels) {
        const url = process.env[`DISCORD_WEBHOOK_${ch}`];
        if (!url) {
            console.log(`❌ No webhook for ${ch}`);
            continue;
        }

        console.log(`📡 Pinging ${ch}...`);
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: `🔔 **SYSTEM TEST**: Discord Outpost Connection [${ch}] - Success`,
                    username: "AutoCorp Nexus",
                    avatar_url: "https://api.dicebear.com/7.x/bottts/png?seed=Nexus&backgroundColor=000000"
                })
            });

            if (res.ok) {
                console.log(`✅ ${ch} SUCCESS`);
            } else {
                console.log(`❌ ${ch} FAILED: ${res.status} ${await res.text()}`);
            }
        } catch (e) {
            console.log(`💥 ${ch} ERROR: ${e.message}`);
        }
    }
}

testDiscord();
