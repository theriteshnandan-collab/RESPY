import { Resend } from 'resend';
import { ExternalServiceAdapter, ServiceType, ExternalServicePayload } from "../adapter";

export class ResendAdapter implements ExternalServiceAdapter {
    serviceType = ServiceType.EMAIL;
    private client: Resend | null = null;
    private apiKey: string;
    private fromEmail: string;

    constructor() {
        this.apiKey = process.env.RESEND_API_KEY || "";
        // Default to a verified domain or the testing domain 'onboarding@resend.dev'
        this.fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

        if (this.apiKey) {
            this.client = new Resend(this.apiKey);
        }
    }

    async connect(): Promise<boolean> {
        return !!this.client;
    }

    async send(payload: ExternalServicePayload): Promise<string> {
        if (!this.client) {
            throw new Error("Resend Client not initialized (Missing API Key)");
        }

        const { to, subject, body } = payload;

        if (!to || !subject || !body) {
            throw new Error("Missing required email fields (to, subject, body)");
        }

        try {
            const data = await this.client.emails.send({
                from: this.fromEmail,
                to: to, // In Resend Sandbox, this must be YOUR email.
                subject: subject,
                html: body,
                text: stripHtml(body)
            });

            if (data.error) {
                console.error("Resend API Error:", data.error);
                throw new Error("Failed to send email via Resend");
            }

            return data.data?.id || `resend-${Date.now()}`;
        } catch (error) {
            console.error("Resend Exception:", error);
            throw error;
        }
    }
}

function stripHtml(html: string) {
    return html.replace(/<[^>]*>?/gm, '');
}
