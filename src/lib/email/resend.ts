import { Resend } from "resend";

const API_KEY = process.env.RESEND_API_KEY;
const resend = API_KEY ? new Resend(API_KEY) : null;

export async function sendEmail({
    to,
    subject,
    html,
    text,
}: {
    to: string;
    subject: string;
    html: string;
    text?: string;
}) {
    if (!resend) {
        console.warn("RESEND_API_KEY not found. Email simulation only.");
        await new Promise((r) => setTimeout(r, 1000)); // Mock delay
        return { success: true, mocked: true };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: "Autocorp Agent <onboarding@resend.dev>", // Default Resend test email
            to: [to],
            subject: subject,
            html: html,
            text: text,
        });

        if (error) {
            console.error("Resend API Error:", error);
            return { success: false, error: error.message };
        }

        return { success: true, mocked: false, messageId: data?.id };
    } catch (err) {
        console.error("Resend Unexpected Error:", err);
        return { success: false, error: (err as Error).message };
    }
}
