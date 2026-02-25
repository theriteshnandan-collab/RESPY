/**
 * AUTOCORP Phase 20: The Pulse API
 * 
 * This is the HEARTBEAT of the self-driving company.
 * Call this endpoint via Cron to wake up agents and execute their goals.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { orchestrator } from "@/lib/agents/core";
import type { AgentType, TaskPriority } from "@/lib/agents/core/types";

// Initialize Supabase with service role for backend operations
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface AgentGoal {
    id: string;
    user_id: string;
    agent_type: AgentType;
    description: string;
    frequency: string;
    priority: TaskPriority;
    run_count: number;
    max_runs: number | null;
}

/**
 * POST /api/pulse
 * The heartbeat that wakes up agents to pursue their goals
 */
export async function POST(request: NextRequest) {
    // Optional: Add a secret key for security
    const authHeader = request.headers.get("x-pulse-secret");
    const pulseSecret = process.env.PULSE_SECRET;

    if (pulseSecret && authHeader !== pulseSecret) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const now = new Date();

        // 1. Find all due goals
        const { data: dueGoals, error: fetchError } = await supabase
            .from("agent_goals")
            .select("*")
            .eq("status", "active")
            .lte("next_run_at", now.toISOString())
            .order("priority", { ascending: true }); // critical first

        if (fetchError) {
            console.error("[Pulse] Error fetching goals:", fetchError);
            return NextResponse.json(
                { success: false, error: "Database error", details: fetchError.message },
                { status: 500 }
            );
        }

        if (!dueGoals || dueGoals.length === 0) {
            return NextResponse.json({
                success: true,
                message: "No goals due",
                triggered: 0,
                timestamp: now.toISOString()
            });
        }

        console.log(`[Pulse] Found ${dueGoals.length} due goals`);

        // 2. Process each goal
        const results: Array<{ goalId: string; taskId: string; status: string }> = [];

        for (const goal of dueGoals as AgentGoal[]) {
            // Check if max runs reached
            if (goal.max_runs !== null && goal.run_count >= goal.max_runs) {
                await supabase
                    .from("agent_goals")
                    .update({ status: "completed" })
                    .eq("id", goal.id);
                continue;
            }

            // Submit task to orchestrator
            const task = orchestrator.submit(goal.agent_type, goal.description, {
                priority: goal.priority,
                userId: goal.user_id,
                context: { goalId: goal.id, isAutonomous: true }
            });

            // Record the run
            await supabase.from("goal_runs").insert({
                goal_id: goal.id,
                task_id: task.id,
                status: "pending"
            });

            // Calculate next run time
            const nextRun = calculateNextRun(goal.frequency, now);

            // Update the goal
            await supabase
                .from("agent_goals")
                .update({
                    last_run_at: now.toISOString(),
                    next_run_at: nextRun?.toISOString() || null,
                    run_count: goal.run_count + 1,
                    status: goal.frequency === "once" ? "completed" : "active"
                })
                .eq("id", goal.id);

            results.push({
                goalId: goal.id,
                taskId: task.id,
                status: "triggered"
            });

            console.log(`[Pulse] Triggered goal ${goal.id} -> Task ${task.id}`);
        }

        return NextResponse.json({
            success: true,
            message: `Triggered ${results.length} goals`,
            triggered: results.length,
            results,
            timestamp: now.toISOString()
        });

    } catch (error) {
        console.error("[Pulse] Error:", error);
        return NextResponse.json(
            { success: false, error: "Internal error", details: String(error) },
            { status: 500 }
        );
    }
}

/**
 * GET /api/pulse
 * Status check - useful for monitoring
 */
export async function GET() {
    try {
        // Count active goals
        const { count: activeGoals } = await supabase
            .from("agent_goals")
            .select("*", { count: "exact", head: true })
            .eq("status", "active");

        // Count due goals
        const { count: dueGoals } = await supabase
            .from("agent_goals")
            .select("*", { count: "exact", head: true })
            .eq("status", "active")
            .lte("next_run_at", new Date().toISOString());

        return NextResponse.json({
            success: true,
            status: "alive",
            activeGoals: activeGoals || 0,
            dueGoals: dueGoals || 0,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        return NextResponse.json({
            success: false,
            status: "error",
            error: String(error)
        }, { status: 500 });
    }
}

// Helper function to calculate next run time
function calculateNextRun(frequency: string, current: Date): Date | null {
    const next = new Date(current);

    switch (frequency) {
        case "hourly":
            next.setHours(next.getHours() + 1);
            break;
        case "daily":
            next.setDate(next.getDate() + 1);
            break;
        case "weekly":
            next.setDate(next.getDate() + 7);
            break;
        case "monthly":
            next.setMonth(next.getMonth() + 1);
            break;
        case "once":
            return null;
        default:
            next.setDate(next.getDate() + 1);
    }

    return next;
}
