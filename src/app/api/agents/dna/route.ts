/**
 * AUTOCORP Phase 21: Agent DNA API
 * CRUD operations for agent blueprints and forking
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * GET /api/agents/dna - List agent DNA blueprints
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
        const { searchParams } = new URL(request.url);
        const includeTemplates = searchParams.get("templates") === "true";
        const agentType = searchParams.get("type");

        let query = supabase
            .from("agent_dna")
            .select("*")
            .order("success_rate", { ascending: false });

        // Filter by ownership or templates
        if (includeTemplates) {
            query = query.or(`created_by.eq.${auth.userId},is_template.eq.true`);
        } else {
            query = query.eq("created_by", auth.userId);
        }

        // Filter by type
        if (agentType) {
            query = query.eq("agent_type", agentType);
        }

        const { data: agents, error } = await query;

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: agents
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * POST /api/agents/dna - Create a new agent DNA or fork an existing one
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
        const { action } = body;

        // FORK: Clone an existing agent
        if (action === "fork") {
            const { source_id, name } = body;

            if (!source_id) {
                return NextResponse.json(
                    { success: false, error: "Missing source_id for fork" },
                    { status: 400 }
                );
            }

            // Use the database function to fork
            const { data, error } = await supabase
                .rpc("fork_agent", {
                    source_agent_id: source_id,
                    new_owner_id: auth.userId,
                    new_name: name || null
                });

            if (error) {
                return NextResponse.json(
                    { success: false, error: error.message },
                    { status: 500 }
                );
            }

            // Fetch the forked agent
            const { data: forkedAgent } = await supabase
                .from("agent_dna")
                .select("*")
                .eq("id", data)
                .single();

            return NextResponse.json({
                success: true,
                message: "Agent forked successfully",
                data: forkedAgent
            }, { status: 201 });
        }

        // CREATE: New agent from scratch
        const { name, agent_type, system_prompt, personality, tools, is_template } = body;

        if (!name || !agent_type || !system_prompt) {
            return NextResponse.json(
                { success: false, error: "Missing required fields: name, agent_type, system_prompt" },
                { status: 400 }
            );
        }

        const { data: agent, error } = await supabase
            .from("agent_dna")
            .insert({
                name,
                agent_type,
                system_prompt,
                personality: personality || null,
                tools: tools || [],
                is_template: is_template || false,
                created_by: auth.userId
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
            message: "Agent DNA created",
            data: agent
        }, { status: 201 });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * PATCH /api/agents/dna - Update agent DNA (mutate)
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
                { success: false, error: "Missing agent DNA id" },
                { status: 400 }
            );
        }

        // Get current state for mutation logging
        const { data: currentAgent } = await supabase
            .from("agent_dna")
            .select("*")
            .eq("id", id)
            .eq("created_by", auth.userId)
            .single();

        if (!currentAgent) {
            return NextResponse.json(
                { success: false, error: "Agent not found or unauthorized" },
                { status: 404 }
            );
        }

        // Only allow certain fields
        const allowedFields = ["name", "system_prompt", "personality", "tools", "status", "is_template"];
        const filteredUpdates: Record<string, unknown> = {};

        for (const key of Object.keys(updates)) {
            if (allowedFields.includes(key)) {
                filteredUpdates[key] = updates[key];
            }
        }

        // Increment version on prompt changes
        if (filteredUpdates.system_prompt && filteredUpdates.system_prompt !== currentAgent.system_prompt) {
            filteredUpdates.version = currentAgent.version + 1;

            // Log the mutation
            await supabase.from("agent_mutations").insert({
                agent_dna_id: id,
                mutation_type: "prompt_update",
                previous_value: { system_prompt: currentAgent.system_prompt },
                new_value: { system_prompt: filteredUpdates.system_prompt },
                mutated_by: "user"
            });
        }

        const { data: agent, error } = await supabase
            .from("agent_dna")
            .update(filteredUpdates)
            .eq("id", id)
            .eq("created_by", auth.userId)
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
            message: "Agent DNA mutated",
            data: agent
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/agents/dna - Deprecate an agent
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
                { success: false, error: "Missing agent DNA id" },
                { status: 400 }
            );
        }

        // Soft delete - mark as deprecated
        const { error } = await supabase
            .from("agent_dna")
            .update({ status: "deprecated" })
            .eq("id", id)
            .eq("created_by", auth.userId);

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Agent deprecated"
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}
