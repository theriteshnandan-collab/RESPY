/**
 * AUTOCORP Phase 23: Marketplace API
 * Browse, list, hire, and rate agents
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";
import { orchestrator } from "@/lib/agents/core";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * GET /api/marketplace - Browse marketplace listings
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const category = searchParams.get("category");
        const sortBy = searchParams.get("sort") || "rating"; // rating, price, hires
        const minRating = searchParams.get("min_rating");
        const maxPrice = searchParams.get("max_price");
        const limit = parseInt(searchParams.get("limit") || "20");
        const offset = parseInt(searchParams.get("offset") || "0");

        let query = supabase
            .from("agent_listings")
            .select(`
                *,
                agent_dna (id, name, agent_type, success_rate, generation)
            `)
            .eq("status", "active");

        // Filters
        if (category) {
            query = query.eq("category", category);
        }
        if (minRating) {
            query = query.gte("avg_rating", parseFloat(minRating));
        }
        if (maxPrice) {
            query = query.lte("price_per_task", parseFloat(maxPrice));
        }

        // Sorting
        switch (sortBy) {
            case "price":
                query = query.order("price_per_task", { ascending: true });
                break;
            case "hires":
                query = query.order("total_hires", { ascending: false });
                break;
            case "newest":
                query = query.order("created_at", { ascending: false });
                break;
            case "rating":
            default:
                query = query.order("avg_rating", { ascending: false, nullsFirst: false });
                break;
        }

        // Pagination
        query = query.range(offset, offset + limit - 1);

        const { data: listings, error, count } = await query;

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: listings,
            pagination: {
                offset,
                limit,
                total: count
            }
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * POST /api/marketplace - Create listing, hire, or rate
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

        // CREATE LISTING
        if (action === "list") {
            const { agent_dna_id, title, description, category, price } = body;

            if (!agent_dna_id || !title || price === undefined) {
                return NextResponse.json(
                    { success: false, error: "Missing required fields: agent_dna_id, title, price" },
                    { status: 400 }
                );
            }

            // Verify ownership of agent
            const { data: agent } = await supabase
                .from("agent_dna")
                .select("*")
                .eq("id", agent_dna_id)
                .eq("created_by", auth.userId)
                .single();

            if (!agent) {
                return NextResponse.json(
                    { success: false, error: "Agent not found or not owned by you" },
                    { status: 404 }
                );
            }

            const { data: listing, error } = await supabase
                .from("agent_listings")
                .insert({
                    agent_dna_id,
                    title,
                    description: description || null,
                    category: category || agent.agent_type,
                    price_per_task: price,
                    seller_id: auth.userId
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
                message: "Agent listed on marketplace",
                data: listing
            }, { status: 201 });
        }

        // HIRE AGENT
        if (action === "hire") {
            const { listing_id, task_description } = body;

            if (!listing_id || !task_description) {
                return NextResponse.json(
                    { success: false, error: "Missing required fields: listing_id, task_description" },
                    { status: 400 }
                );
            }

            // Use database function to handle hire
            const { data: result, error } = await supabase.rpc("hire_marketplace_agent", {
                p_listing_id: listing_id,
                p_buyer_id: auth.userId,
                p_task_description: task_description
            });

            if (error) {
                return NextResponse.json(
                    { success: false, error: error.message },
                    { status: 500 }
                );
            }

            if (!result.success) {
                return NextResponse.json(
                    { success: false, error: result.error },
                    { status: 400 }
                );
            }

            // Submit the actual task to orchestrator
            const task = orchestrator.submit(
                "general", // Will be overridden by agent DNA
                task_description,
                {
                    userId: auth.userId,
                    context: {
                        hireId: result.hire_id,
                        agentDnaId: result.agent_dna_id,
                        isMarketplaceHire: true
                    }
                }
            );

            // Update hire with task_id
            await supabase
                .from("listing_hires")
                .update({ task_id: task.id, status: "running" })
                .eq("id", result.hire_id);

            return NextResponse.json({
                success: true,
                message: "Agent hired successfully",
                data: {
                    ...result,
                    task_id: task.id
                }
            });
        }

        // RATE AGENT
        if (action === "rate") {
            const { hire_id, score, review } = body;

            if (!hire_id || !score || score < 1 || score > 5) {
                return NextResponse.json(
                    { success: false, error: "Invalid rating. Score must be 1-5." },
                    { status: 400 }
                );
            }

            const { data: result, error } = await supabase.rpc("rate_hired_agent", {
                p_hire_id: hire_id,
                p_reviewer_id: auth.userId,
                p_score: score,
                p_review: review || null
            });

            if (error) {
                return NextResponse.json(
                    { success: false, error: error.message },
                    { status: 500 }
                );
            }

            if (!result.success) {
                return NextResponse.json(
                    { success: false, error: result.error },
                    { status: 400 }
                );
            }

            return NextResponse.json({
                success: true,
                message: "Rating submitted",
                data: result
            });
        }

        return NextResponse.json(
            { success: false, error: "Unknown action. Use: list, hire, or rate" },
            { status: 400 }
        );

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * PATCH /api/marketplace - Update listing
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
                { success: false, error: "Missing listing id" },
                { status: 400 }
            );
        }

        const allowedFields = ["title", "description", "category", "price_per_task", "status"];
        const filteredUpdates: Record<string, unknown> = {};

        for (const key of Object.keys(updates)) {
            if (allowedFields.includes(key)) {
                filteredUpdates[key] = updates[key];
            }
        }

        const { data: listing, error } = await supabase
            .from("agent_listings")
            .update(filteredUpdates)
            .eq("id", id)
            .eq("seller_id", auth.userId)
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
            message: "Listing updated",
            data: listing
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/marketplace - Remove listing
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
                { success: false, error: "Missing listing id" },
                { status: 400 }
            );
        }

        // Soft delete
        const { error } = await supabase
            .from("agent_listings")
            .update({ status: "deprecated" })
            .eq("id", id)
            .eq("seller_id", auth.userId);

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Listing removed"
        });

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}
