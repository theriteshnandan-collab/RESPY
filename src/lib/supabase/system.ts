import { createClient } from "@supabase/supabase-js";
import { Database } from "../../types/database";

/**
 * System Supabase Client
 * 
 * Used for background autonomous tasks (Crons, Heartbeat, Evolution)
 * that don't have a user session or cookie context.
 * Uses the Service Role Key for full database access.
 */
export function createSystemClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
        throw new Error("Missing Supabase System Environment Variables");
    }

    return createClient<Database>(supabaseUrl, supabaseKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });
}
