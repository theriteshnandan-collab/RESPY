
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load .env.local
const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = dotenv.parse(fs.readFileSync(envPath));
    for (const k in envConfig) {
        process.env[k] = envConfig[k];
    }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!; // Using anon key for client-side emulation or service key if avail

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
        success_rate: 100,
        avg_duration: "N/A"
    },
    {
        name: "CTO-01 [The Architect]",
        type: "coder",
        status: "idle",
        progress: 100,
        tasks_completed: 42,
        success_rate: 98,
        avg_duration: "5m"
    },
    {
        name: "CRO-01 [The Rainmaker]",
        type: "sales",
        status: "idle",
        progress: 100,
        tasks_completed: 150,
        success_rate: 92,
        avg_duration: "12m"
    },

    // --- WORKER DRONES ---
    {
        name: "UNIT-MKT-884 [Growth]",
        type: "marketing",
        status: "idle",
        progress: 0,
        tasks_completed: 15,
        success_rate: 88,
        avg_duration: "2m"
    },
    {
        name: "UNIT-RES-900 [Intel]",
        type: "research",
        status: "idle",
        progress: 0,
        tasks_completed: 89,
        success_rate: 95,
        avg_duration: "8m"
    },
    {
        name: "UNIT-DEV-052 [Builder]",
        type: "coder",
        status: "idle",
        progress: 0,
        tasks_completed: 200,
        success_rate: 99,
        avg_duration: "1m"
    },
    {
        name: "UNIT-SAL-101 [Outreach]",
        type: "sales",
        status: "idle",
        progress: 0,
        tasks_completed: 312,
        success_rate: 91,
        avg_duration: "4m"
    }
];

async function seed() {
    console.log("🌱 Seeding Database with Corporate Structure...");

    // 1. Clear existing agents (Optional: remove this if you want to keep old ones)
    // For "Operation Clean Slate", we might want to truncate, but RLS might block delete without service key.
    // Let's just insert for now.

    // Check if agents exist
    const { data: existing } = await supabase.from('agents').select('id');
    if (existing && existing.length > 0) {
        console.log(`⚠️ Database already has ${existing.length} agents. Skipping seed to prevent duplicates.`);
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
