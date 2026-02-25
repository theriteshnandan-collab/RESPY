import { NextResponse } from "next/server";
import { AirGapGovernance } from "@/lib/external/air-gap";
import { ServiceType } from "@/lib/external/adapter";

/**
 * POST /api/agents/trigger-email
 * 
 * Simulates Agent Atlas drafting an outreach email.
 * Demonstrates the full Federation flow:
 * 1. Agent "decides" to send an email
 * 2. Tool queues a proposal via AirGapGovernance
 * 3. User approves in Governance Dashboard
 * 4. Email is sent via Resend
 */
export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => ({}));

        // Use provided email or default to user's own email for testing
        const targetEmail = body.to || "test@example.com";
        const subject = body.subject || "🚀 AUTOCORP Agent Outreach Test";
        const emailBody = body.body || `
            <h1>Hello from Agent Atlas! 🤖</h1>
            <p>This is an automated outreach email drafted by the AUTOCORP Sales Agent.</p>
            <p><strong>Why you're receiving this:</strong> This is a test of our Federation system.</p>
            <p>If you're seeing this, it means:</p>
            <ul>
                <li>✅ The Agent successfully drafted this email</li>
                <li>✅ The proposal was queued for approval</li>
                <li>✅ A human (The Chairman) approved it</li>
                <li>✅ The email was sent via Resend</li>
            </ul>
            <p><em>— Agent Atlas, AUTOCORP Sales Division</em></p>
        `;

        // Simulate agent context
        const agentId = "00000000-0000-0000-0000-000000000001"; // Atlas ID

        console.log(`[Agent Atlas] Drafting email to: ${targetEmail}`);
        console.log(`[Agent Atlas] Subject: ${subject}`);

        // Queue the proposal (THIS IS THE KEY PART)
        const proposalId = await AirGapGovernance.queueProposal(
            agentId,
            ServiceType.EMAIL,
            { to: targetEmail, subject, body: emailBody },
            `Sales Outreach to ${targetEmail}`
        );

        if (!proposalId) {
            return NextResponse.json({
                success: false,
                error: "Failed to queue email proposal"
            }, { status: 500 });
        }

        console.log(`[Agent Atlas] Email proposal queued: ${proposalId}`);
        console.log(`[Agent Atlas] Awaiting Chairman approval...`);

        return NextResponse.json({
            success: true,
            message: "Agent Atlas has drafted an email. Awaiting approval.",
            proposalId,
            target: targetEmail,
            nextStep: "Go to /governance to approve the proposal"
        });

    } catch (error) {
        console.error("[Agent Atlas] Error:", error);
        return NextResponse.json({
            success: false,
            error: String(error)
        }, { status: 500 });
    }
}
