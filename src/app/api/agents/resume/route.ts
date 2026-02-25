/**
 * AUTOCORP Agent Resume API
 * Allows users to approve/deny pending agent actions
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/api-auth";
import {
    getApproval,
    getAllPendingApprovals,
    resolveApproval
} from "@/lib/agents/tools/permission";

// GET: List all pending approvals
export async function GET(request: NextRequest) {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const pending = getAllPendingApprovals();

        return NextResponse.json({
            success: true,
            data: {
                count: pending.length,
                approvals: pending
            }
        });
    } catch (error) {
        console.error("[Resume API] Error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch pending approvals" },
            { status: 500 }
        );
    }
}

// POST: Approve or deny an action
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
        const { approvalId, approved, message } = body;

        if (!approvalId) {
            return NextResponse.json(
                { success: false, error: "Missing approvalId" },
                { status: 400 }
            );
        }

        if (typeof approved !== "boolean") {
            return NextResponse.json(
                { success: false, error: "Missing 'approved' boolean" },
                { status: 400 }
            );
        }

        // Check if approval exists
        const approval = getApproval(approvalId);
        if (!approval) {
            return NextResponse.json(
                { success: false, error: "Approval not found or already resolved" },
                { status: 404 }
            );
        }

        // Resolve it
        const resolved = resolveApproval(approvalId, approved, message);

        if (!resolved) {
            return NextResponse.json(
                { success: false, error: "Failed to resolve approval" },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                approvalId,
                status: approved ? "approved" : "denied",
                message: approved
                    ? "Action approved. Agent will proceed."
                    : "Action denied. Agent execution halted."
            }
        });

    } catch (error) {
        console.error("[Resume API] Error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to process approval" },
            { status: 500 }
        );
    }
}
