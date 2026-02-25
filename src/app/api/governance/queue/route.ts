import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
    try {
        const supabase = await createClient();

        // Fetch all pending external proposals
        // We select specific fields needed for the SwipeDeck
        const { data: proposals, error } = await supabase
            .from("external_proposals")
            .select("*")
            .eq("status", "pending")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Failed to fetch queue", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ proposals });
    } catch (error) {
        console.error("Exception fetching queue", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
