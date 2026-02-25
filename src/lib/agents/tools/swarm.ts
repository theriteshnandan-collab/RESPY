/**
 * AUTOCORP Swarm Tools
 * Tools for agent-to-agent delegation
 */

import { eventBus, createEvent } from "../core/EventBus";
import { ToolDefinition, ToolResult } from "../tools";
import { AgentType, TaskPriority } from "../core/types";

// ============================================
// TOOL: Delegate Task (The Hive Mind)
// ============================================
export const delegateTaskTool: ToolDefinition = {
    name: "delegate_task",
    description: "Delegates a sub-task to another specialized agent. Use this when you need specific expertise (e.g., 'research', 'coder').",
    parameters: {
        agent_type: {
            type: "string",
            description: "Type of agent to hire (sales, research, marketing, coder, outreach, analyst)",
            required: true
        },
        task: {
            type: "string",
            description: "Detailed instruction for the sub-agent",
            required: true
        },
        priority: {
            type: "string",
            description: "Priority level (critical, high, normal, low)",
            required: false
        }
    },
    execute: async (params: {
        agent_type: string;
        task: string;
        priority?: string
    }): Promise<ToolResult> => {
        try {
            // Validate agent type
            const validTypes: AgentType[] = ["sales", "research", "marketing", "coder", "general", "outreach", "analyst"];
            if (!validTypes.includes(params.agent_type as AgentType)) {
                return {
                    success: false,
                    error: `Invalid agent type: ${params.agent_type}. Valid: ${validTypes.join(", ")}`
                };
            }

            // Emit delegation event
            // The Orchestrator listening to the bus will pick this up and spawn the task
            eventBus.emit({
                type: "task:delegate",
                timestamp: new Date(),
                data: {
                    targetAgentType: params.agent_type,
                    task: params.task,
                    priority: params.priority || "normal",
                }
            });

            return {
                success: true,
                data: {
                    message: "Delegation request sent to Orchestrator.",
                    assignedTo: params.agent_type,
                    status: "queued"
                }
            };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    },
};
