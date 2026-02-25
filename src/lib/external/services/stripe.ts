import Stripe from 'stripe';
import { ExternalServiceAdapter, ServiceType, ExternalServicePayload } from "../adapter";

export class StripeAdapter implements ExternalServiceAdapter {
    serviceType = ServiceType.STRIPE;
    private client: Stripe | null = null;

    constructor() {
        const secretKey = process.env.STRIPE_SECRET_KEY;

        if (secretKey) {
            this.client = new Stripe(secretKey, {
                apiVersion: '2024-11-20.acacia',
            });
        }
    }

    async connect(): Promise<boolean> {
        return !!this.client;
    }

    async send(payload: ExternalServicePayload): Promise<string> {
        if (!this.client) {
            throw new Error("Stripe Client not initialized (Missing STRIPE_SECRET_KEY)");
        }

        // Payload can be: { amount, currency, description, customerEmail } for Payment Link
        // Or: { invoiceAmount, customerEmail, dueDate } for Invoice
        // We'll use Payment Links for simplicity (modern Stripe)

        const amount = payload.amount; // In cents (e.g., 5000 = $50.00)
        const currency = payload.currency || "usd";
        const description = payload.description || "AUTOCORP Payment";
        const customerEmail = payload.customerEmail;

        if (!amount) {
            throw new Error("Missing 'amount' in payload (in cents)");
        }

        try {
            // Create a Product (or reuse)
            const product = await this.client.products.create({
                name: description,
            });

            // Create a Price
            const price = await this.client.prices.create({
                unit_amount: amount,
                currency,
                product: product.id,
            });

            // Create a Payment Link
            const paymentLink = await this.client.paymentLinks.create({
                line_items: [{ price: price.id, quantity: 1 }],
                metadata: {
                    generatedBy: "AUTOCORP Agent",
                    customerEmail: customerEmail || "N/A",
                }
            });

            console.log(`[Stripe] Created Payment Link: ${paymentLink.url}`);
            return paymentLink.url;
        } catch (error) {
            console.error("Stripe API Exception:", error);
            throw error;
        }
    }
}
