/**
 * AUTOCORP News Agent (Codename: "Mercury")
 * 
 * MOCK VERSION - For quick testing without LLM latency
 */

import { createClient } from "@supabase/supabase-js";
import { ServiceType } from "../external/adapter";

const MOCK_TWEETS = [
    "🤖 OpenAI x Microsoft = GPT-5 for enterprises. The AI arms race just went nuclear. Your competitors are already using this. Are you? #AI #Enterprise #GPT5",
    "Tesla's Optimus is now in REAL factories. Humanoid robots aren't sci-fi anymore - they're your future coworkers. 🦾 #Robotics #Tesla #Automation",
    "DeepMind just cracked protein folding. Drug discovery will never be the same. This is bigger than ChatGPT. #DeepMind #BioTech #AI",
    "New startup raised $100M to build autonomous AI agents. The future of work is here: Agents doing work while you sleep. 💰 #Startups #AIAgents",
];

export async function runNewsAgent(): Promise<{
    success: boolean;
    topic?: string;
    proposalId?: string;
    error?: string;
}> {
    try {
        console.log("[Mercury] 🚀 Mock Mode Active");

        // Pick a random tweet
        const tweetText = MOCK_TWEETS[Math.floor(Math.random() * MOCK_TWEETS.length)];
        console.log(`[Mercury] ✍️ Selected tweet: "${tweetText.substring(0, 60)}..."`);

        // Queue to Supabase directly
        console.log("[Mercury] 📤 Queuing to Supabase...");

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
            return { success: false, error: "Missing Supabase credentials" };
        }

        const supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false, autoRefreshToken: false }
        });

        const { data, error: dbError } = await supabase
            .from("external_proposals")
            .insert({
                agent_id: "00000000-0000-0000-0000-000000000002", // Mercury
                service_type: ServiceType.TWITTER,
                payload: { body: tweetText },
                description: `Mercury drafted: "${tweetText.substring(0, 50)}..."`,
                status: "pending"
            })
            .select("id")
            .single();

        if (dbError) {
            console.error("[Mercury] ❌ DB Error:", dbError);
            return { success: false, error: `DB Error: ${dbError.message}` };
        }

        const proposalId = data?.id;
        console.log(`[Mercury] ✅ Tweet queued! Proposal ID: ${proposalId}`);

        return {
            success: true,
            topic: "AI & Automation",
            proposalId,
        };

    } catch (error) {
        console.error("[Mercury] ❌ Exception:", error);
        return { success: false, error: String(error) };
    }
}
