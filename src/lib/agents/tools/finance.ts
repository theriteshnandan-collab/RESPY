import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { AirGapGovernance } from "../../external/air-gap";
import { ServiceType } from "../../external/adapter";

export const createPaymentLinkTool = tool(
    async ({ amount, description, customerEmail, agentId }) => {
        try {
            const finalAgentId = agentId || "00000000-0000-0000-0000-000000000000";

            // Amount is in dollars, we convert to cents for Stripe
            const amountInCents = Math.round(amount * 100);

            const proposalId = await AirGapGovernance.queueProposal(
                finalAgentId,
                ServiceType.STRIPE,
                {
                    amount: amountInCents,
                    currency: "usd",
                    description,
                    customerEmail
                },
                `Create Payment Link: $${amount.toFixed(2)} - ${description}`
            );

            if (!proposalId) {
                return JSON.stringify({ success: false, error: "Failed to queue payment proposal." });
            }

            return JSON.stringify({
                success: true,
                status: "PENDING_APPROVAL",
                proposalId,
                message: `Payment link request queued ($${amount.toFixed(2)}). Awaiting Chairman approval.`
            });

        } catch (error) {
            return JSON.stringify({ success: false, error: String(error) });
        }
    },
    {
        name: "create_payment_link",
        description: "Creates a Stripe Payment Link to charge a customer. REQUIRES HUMAN APPROVAL. Use this to invoice clients.",
        schema: z.object({
            amount: z.number().positive().describe("Amount in USD (e.g., 50 for $50.00)"),
            description: z.string().describe("What is this payment for?"),
            customerEmail: z.string().email().optional().describe("Customer's email (optional)"),
            agentId: z.string().optional().describe("Agent ID"),
        })
    }
);
