import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
    try {
        const { proposalId } = await req.json();

        if (!proposalId) {
            return NextResponse.json({ error: "Missing proposalId" }, { status: 400 });
        }

        const supabase = await createClient();

        const { error } = await supabase
            .from("external_proposals")
            .update({ status: "rejected" })
            .eq("id", proposalId);

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
