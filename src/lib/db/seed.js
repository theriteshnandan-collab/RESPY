
const { createClient } = require('@supabase/supabase-js');
// const dotenv = require('dotenv'); // Removed dependency
const path = require('path');
const fs = require('fs');

// Load .env.local
const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
        // Simple manual parsing
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim().replace(/^['"](.*)['"]$/, '$1'); // Remove quotes
            process.env[key] = value;
        }
    });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("❌ Missing Supabase credentials in .env.local");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const AGENTS = [
    // --- THE C-SUITE ---
    {
        name: "CEO-01 [The Visionary]",
        type: "general",
        status: "idle",
        progress: 100,
        tasks_completed: 1,
        success_rate: 100
    },
    {
        name: "CTO-01 [The Architect]",
        type: "coder",
        status: "idle",
        progress: 100,
        tasks_completed: 42,
        success_rate: 98
    },
    {
        name: "COO-01 [The Operator]",
        type: "general",
        status: "idle",
        progress: 100,
        tasks_completed: 1024,
        success_rate: 99
    },
    {
        name: "CRO-01 [The Rainmaker]",
        type: "sales",
        status: "idle",
        progress: 100,
        tasks_completed: 150,
        success_rate: 92
    },

    // --- WORKER DRONES ---
    {
        name: "UNIT-MKT-884 [Growth]",
        type: "marketing",
        status: "idle",
        progress: 0,
        tasks_completed: 15,
        success_rate: 88
    },
    {
        name: "UNIT-RES-900 [Intel]",
        type: "research",
        status: "idle",
        progress: 0,
        tasks_completed: 89,
        success_rate: 95
    },
    {
        name: "UNIT-DEV-052 [Builder]",
        type: "coder",
        status: "idle",
        progress: 0,
        tasks_completed: 200,
        success_rate: 99
    },
    {
        name: "UNIT-SAL-101 [Outreach]",
        type: "sales",
        status: "idle",
        progress: 0,
        tasks_completed: 312,
        success_rate: 91
    }
];

async function seed() {
    console.log("🌱 Seeding Database with Corporate Structure...");

    // Check if agents exist
    const { data: existing, error: fetchError } = await supabase.from('agents').select('id');

    if (fetchError) {
        console.error("❌ Error connecting to DB:", fetchError.message);
        return;
    }

    if (existing && existing.length > 0) {
        console.log(`⚠️ Database already has ${existing.length} agents. Skipping seed.`);
        return;
    }

    const { error } = await supabase.from('agents').insert(AGENTS);

    if (error) {
        console.error("❌ Seeding Failed:", error.message);
    } else {
        console.log("✅ Corporate Hierarchy Established.");
        console.log("   - CEO, CTO, CRO Online.");
        console.log("   - 4 Worker Units Online.");
    }
}

seed();
