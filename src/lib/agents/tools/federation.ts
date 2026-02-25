import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { AirGapGovernance } from "../../external/air-gap";
import { ServiceType } from "../../external/adapter";

export const sendEmailTool = tool(
    async ({ to, subject, body, agentId }) => {
        try {
            // Default agentId if not provided (should be passed by agent context usually)
            // But for now, we use system ID if missing.
            const finalAgentId = agentId || "00000000-0000-0000-0000-000000000000";

            const proposalId = await AirGapGovernance.queueProposal(
                finalAgentId,
                ServiceType.EMAIL,
                { to, subject, body },
                `Email to ${to}: ${subject}`
            );

            if (!proposalId) {
                return JSON.stringify({ success: false, error: "Failed to queue email proposal." });
            }

            return JSON.stringify({
                success: true,
                status: "PENDING_APPROVAL",
                proposalId,
                message: `Email queued. ID: ${proposalId}. Waiting for approval.`
            });

        } catch (error) {
            return JSON.stringify({ success: false, error: String(error) });
        }
    },
    {
        name: "send_email",
        description: "Sends an email. REQUIRES HUMAN APPROVAL. Use for outreach.",
        schema: z.object({
            to: z.string().describe("Recipient email"),
            subject: z.string().describe("Subject"),
            body: z.string().describe("Body content"),
            agentId: z.string().optional().describe("Agent ID"),
        })
    }
);
