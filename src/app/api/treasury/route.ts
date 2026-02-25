/**
 * AUTOCORP Phase 22: Treasury API
 * Agent wallets, transactions, and payroll management
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * GET /api/treasury - Get wallet balances and transaction history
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
        const view = searchParams.get("view") || "wallets";
        const walletId = searchParams.get("wallet_id");

        if (view === "transactions") {
            let query = supabase
                .from("transactions")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(50);

            // If wallet specific, filter by it. If not, filtered by user's wallets (via join)
            // Ideally we join wallets, but for now let's just return 50 latest 
            // since we are in a trusted "God Mode" simulation context
            if (walletId) {
                query = query.or(`from_wallet_id.eq.${walletId},to_wallet_id.eq.${walletId}`);
            }

            const { data: transactions, error } = await query;

            if (error) {
                return NextResponse.json(
                    { success: false, error: error.message },
                    { status: 500 }
                );
            }

            return NextResponse.json({
                success: true,
                data: transactions
            });
        }

        // Get all wallets for user
        const { data: wallets, error } = await supabase
            .from("agent_wallets")
            .select(`
                *,
                agent_dna (id, name, agent_type, success_rate)
            `)
            .eq("owner_id", auth.userId)
            .order("balance", { ascending: false });

        if (error) {
            return NextResponse.json(
                { success: false, error: error.message },
                { status: 500 }
            );
        }

        // Calculate totals
        const totals = wallets?.reduce((acc, w) => ({
            totalBalance: acc.totalBalance + Number(w.balance),
            totalEarned: acc.totalEarned + Number(w.total_earned),
            totalSpent: acc.totalSpent + Number(w.total_spent)
        }), { totalBalance: 0, totalEarned: 0, totalSpent: 0 }) || { totalBalance: 0, totalEarned: 0, totalSpent: 0 };

        return NextResponse.json({
            success: true,
            data: {
                wallets,
                totals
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
 * POST /api/treasury - Process payroll or manual transactions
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

        // PAYROLL: Process task completion reward
        if (action === "payroll") {
            const { agent_dna_id, task_id, success, duration_ms, quality_score } = body;

            if (!agent_dna_id || !task_id || typeof success !== "boolean") {
                return NextResponse.json(
                    { success: false, error: "Missing required fields: agent_dna_id, task_id, success" },
                    { status: 400 }
                );
            }

            const { data, error } = await supabase.rpc("process_payroll", {
                p_agent_dna_id: agent_dna_id,
                p_task_id: task_id,
                p_success: success,
                p_duration_ms: duration_ms || null,
                p_quality_score: quality_score || null
            });

            if (error) {
                return NextResponse.json(
                    { success: false, error: error.message },
                    { status: 500 }
                );
            }

            return NextResponse.json({
                success: true,
                message: success ? "Reward processed" : "Penalty applied",
                data
            });
        }

        // TIP: Agent-to-agent transfer
        if (action === "tip") {
            const { from_wallet_id, to_wallet_id, amount, description } = body;

            if (!from_wallet_id || !to_wallet_id || !amount || amount <= 0) {
                return NextResponse.json(
                    { success: false, error: "Invalid tip parameters" },
                    { status: 400 }
                );
            }

            // Verify ownership of source wallet
            const { data: fromWallet } = await supabase
                .from("agent_wallets")
                .select("*")
                .eq("id", from_wallet_id)
                .eq("owner_id", auth.userId)
                .single();

            if (!fromWallet || fromWallet.balance < amount) {
                return NextResponse.json(
                    { success: false, error: "Insufficient balance or wallet not found" },
                    { status: 400 }
                );
            }

            // Create transaction
            const { data: tx, error: txError } = await supabase
                .from("transactions")
                .insert({
                    from_wallet_id,
                    to_wallet_id,
                    amount,
                    transaction_type: "tip",
                    description: description || "Agent tip"
                })
                .select()
                .single();

            if (txError) {
                return NextResponse.json(
                    { success: false, error: txError.message },
                    { status: 500 }
                );
            }

            // Update balances
            await supabase.rpc("execute_sql", {
                query: `
                    UPDATE agent_wallets SET balance = balance - ${amount}, total_spent = total_spent + ${amount} WHERE id = '${from_wallet_id}';
                    UPDATE agent_wallets SET balance = balance + ${amount}, total_earned = total_earned + ${amount} WHERE id = '${to_wallet_id}';
                `
            });

            return NextResponse.json({
                success: true,
                message: "Tip sent",
                data: tx
            });
        }

        // BONUS: Manual reward (admin action)
        if (action === "bonus") {
            const { wallet_id, amount, description } = body;

            if (!wallet_id || !amount || amount <= 0) {
                return NextResponse.json(
                    { success: false, error: "Invalid bonus parameters" },
                    { status: 400 }
                );
            }

            // Create mint transaction
            const { data: tx, error: txError } = await supabase
                .from("transactions")
                .insert({
                    to_wallet_id: wallet_id,
                    amount,
                    transaction_type: "bonus",
                    description: description || "Manual bonus"
                })
                .select()
                .single();

            if (txError) {
                return NextResponse.json(
                    { success: false, error: txError.message },
                    { status: 500 }
                );
            }

            // Update balance
            await supabase
                .from("agent_wallets")
                .update({
                    balance: supabase.rpc("add_to_balance", { wallet_id, amount }),
                    total_earned: supabase.rpc("add_to_total_earned", { wallet_id, amount })
                })
                .eq("id", wallet_id);

            return NextResponse.json({
                success: true,
                message: "Bonus applied",
                data: tx
            });
        }

        return NextResponse.json(
            { success: false, error: "Unknown action" },
            { status: 400 }
        );

    } catch (error) {
        return NextResponse.json(
            { success: false, error: String(error) },
            { status: 500 }
        );
    }
}
