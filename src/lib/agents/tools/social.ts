import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { AirGapGovernance } from "../../external/air-gap";
import { ServiceType } from "../../external/adapter";

export const postTweetTool = tool(
    async ({ text, agentId }) => {
        try {
            const finalAgentId = agentId || "00000000-0000-0000-0000-000000000000";

            const proposalId = await AirGapGovernance.queueProposal(
                finalAgentId,
                ServiceType.TWITTER,
                { body: text },
                `Post Tweet: "${text.substring(0, 50)}..."`
            );

            if (!proposalId) {
                return JSON.stringify({ success: false, error: "Failed to queue tweet proposal." });
            }

            return JSON.stringify({
                success: true,
                status: "PENDING_APPROVAL",
                proposalId,
                message: `Tweet queued. ID: ${proposalId}. Waiting for approval.`
            });

        } catch (error) {
            return JSON.stringify({ success: false, error: String(error) });
        }
    },
    {
        name: "post_tweet",
        description: "Drafts a Tweet (X Post). REQUIRES HUMAN APPROVAL. Use this to engage with the public.",
        schema: z.object({
            text: z.string().max(280).describe("The content of the tweet"),
            agentId: z.string().optional().describe("Agent ID"),
        })
    }
);
