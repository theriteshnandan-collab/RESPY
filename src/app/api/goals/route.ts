/**
 * AUTOCORP Goals API
 * CRUD operations for autonomous agent goals
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * GET /api/goals - List all goals for the authenticated user
 */
export async function GET(request: NextRequest) {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const { data: goals, error } = await supabase
            .from("agent_goals")
            .select("*")
            .eq("user_id", auth.userId)
            .order("created_at", { ascending: false });

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: goals
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * POST /api/goals - Create a new goal
 */
export async function POST(request: NextRequest) {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const body = await request.json();
        const { agent_type, description, frequency, priority, max_runs } = body;

        // Validation
        if (!agent_type || !description || !frequency) {
            return NextResponse.json(
                { success: false, error: "Missing required fields: agent_type, description, frequency" },
                { status: 400 }
            );
        }

        const validTypes = ["sales", "research", "marketing", "coder", "general", "outreach", "analyst"];
        if (!validTypes.includes(agent_type)) {
            return NextResponse.json(
                { success: false, error: `Invalid agent_type. Must be one of: ${validTypes.join(", ")}` },
                { status: 400 }
            );
        }

        const validFrequencies = ["hourly", "daily", "weekly", "monthly", "once"];
        if (!validFrequencies.includes(frequency)) {
            return NextResponse.json(
                { success: false, error: `Invalid frequency. Must be one of: ${validFrequencies.join(", ")}` },
                { status: 400 }
            );
        }

        // Create the goal
        const { data: goal, error } = await supabase
            .from("agent_goals")
            .insert({
                user_id: auth.userId,
                agent_type,
                description,
                frequency,
                priority: priority || "normal",
                max_runs: max_runs || null,
                next_run_at: new Date().toISOString() // Start immediately
            })
            .select()
            .single();

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Goal created successfully",
            data: goal
        }, { status: 201 });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * PATCH /api/goals - Update a goal (pause/resume/modify)
 */
export async function PATCH(request: NextRequest) {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const body = await request.json();
        const { id, ...updates } = body;

        if (!id) {
            return NextResponse.json(
                { success: false, error: "Missing goal id" },
                { status: 400 }
            );
        }

        // Only allow certain fields to be updated
        const allowedFields = ["status", "description", "frequency", "priority", "max_runs"];
        const filteredUpdates: Record<string, unknown> = {};

        for (const key of Object.keys(updates)) {
            if (allowedFields.includes(key)) {
                filteredUpdates[key] = updates[key];
            }
        }

        const { data: goal, error } = await supabase
            .from("agent_goals")
            .update(filteredUpdates)
            .eq("id", id)
            .eq("user_id", auth.userId) // Security: ensure user owns this goal
            .select()
            .single();

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Goal updated",
            data: goal
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/goals - Delete a goal
 */
export async function DELETE(request: NextRequest) {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { success: false, error: "Missing goal id" },
                { status: 400 }
            );
        }

        const { error } = await supabase
            .from("agent_goals")
            .delete()
            .eq("id", id)
            .eq("user_id", auth.userId); // Security: ensure user owns this goal

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Goal deleted"
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}
