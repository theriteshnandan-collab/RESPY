/**
 * AUTOCORP Permission Tools
 * Human-in-the-Loop approval system
 */

import { eventBus } from "../core/EventBus";
import { ToolDefinition, ToolResult } from "../tools";

// In-memory store for pending approvals (production: use DB)
const pendingApprovals = new Map<string, {
    taskId?: string;
    agentId?: string;
    action: string;
    reason: string;
    createdAt: Date;
    status: "pending" | "approved" | "denied";
    userResponse?: string;
}>();

// ============================================
// TOOL: Ask Permission (The Kill Switch)
// ============================================
export const askPermissionTool: ToolDefinition = {
    name: "ask_permission",
    description: "CRITICAL: Use this BEFORE performing any sensitive action like sending emails, spending money, deleting data, or executing code. Pauses execution until the user approves.",
    parameters: {
        action: {
            type: "string",
            description: "What action you want to perform (e.g., 'Send email to john@example.com')",
            required: true
        },
        reason: {
            type: "string",
            description: "Why this action is necessary",
            required: true
        }
    },
    execute: async (params: {
        action: string;
        reason: string;
        _taskId?: string;
        _agentId?: string;
    }): Promise<ToolResult> => {
        try {
            const approvalId = `approval-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

            // Store the pending approval
            pendingApprovals.set(approvalId, {
                taskId: params._taskId,
                agentId: params._agentId,
                action: params.action,
                reason: params.reason,
                createdAt: new Date(),
                status: "pending"
            });

            // Emit waiting event for UI
            eventBus.emit({
                type: "agent:waiting",
                timestamp: new Date(),
                taskId: params._taskId,
                agentId: params._agentId,
                data: {
                    approvalId,
                    action: params.action,
                    reason: params.reason,
                    message: "Awaiting user approval"
                }
            });

            console.log(`[Permission] Approval requested: ${approvalId} - "${params.action}"`);

            // For now: Return immediately with the approval ID
            // The calling code should check for this special response
            return {
                success: true,
                data: {
                    status: "WAITING_FOR_APPROVAL",
                    approvalId,
                    message: `Action "${params.action}" requires human approval. Approval ID: ${approvalId}. Please wait for user response before proceeding.`
                }
            };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    },
};

// ============================================
// APPROVAL MANAGEMENT API
// ============================================

export function getApproval(approvalId: string) {
    return pendingApprovals.get(approvalId);
}

export function getAllPendingApprovals() {
    return Array.from(pendingApprovals.entries())
        .filter(([_, v]) => v.status === "pending")
        .map(([id, data]) => ({ id, ...data }));
}

export function resolveApproval(approvalId: string, approved: boolean, userResponse?: string): boolean {
    const approval = pendingApprovals.get(approvalId);
    if (!approval || approval.status !== "pending") {
        return false;
    }

    approval.status = approved ? "approved" : "denied";
    approval.userResponse = userResponse;

    // Emit resolution event
    eventBus.emit({
        type: approved ? "task:completed" : "task:failed",
        timestamp: new Date(),
        taskId: approval.taskId,
        agentId: approval.agentId,
        data: {
            approvalId,
            resolution: approval.status,
            userResponse
        }
    });

    console.log(`[Permission] Approval ${approvalId} ${approval.status}: ${userResponse || "(no message)"}`);
    return true;
}
