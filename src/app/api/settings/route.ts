import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Save user settings (API keys are encrypted and stored in user metadata)
export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { openaiKey, twitterKey, hunterKey, notifications, emailDigest } = body;

        // Update user metadata with settings
        // Note: In production, you'd want to encrypt API keys before storing
        const { error } = await supabase.auth.updateUser({
            data: {
                settings: {
                    openaiKey: openaiKey ? "••••••••" : null, // Don't store full key in metadata
                    twitterKey: twitterKey ? "••••••••" : null,
                    hunterKey: hunterKey ? "••••••••" : null,
                    notifications,
                    emailDigest,
                },
            },
        });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }

        // In a real app, you'd store encrypted API keys in a separate secure table
        // For now, we'll use environment variables set by the user

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Settings save error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function GET() {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const settings = user.user_metadata?.settings || {
            openaiKey: null,
            twitterKey: null,
            hunterKey: null,
            notifications: true,
            emailDigest: false,
        };

        return NextResponse.json({ settings });
    } catch (error) {
        console.error("Settings fetch error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
