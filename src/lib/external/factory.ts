import { ExternalServiceAdapter, ServiceType } from "./adapter";
import { ResendAdapter } from "./services/resend";
import { TwitterAdapter } from "./services/twitter";
import { StripeAdapter } from "./services/stripe";
import { MockAdapter } from "./services/mock";

export class ServiceFactory {
    static getAdapter(type: ServiceType): ExternalServiceAdapter {
        switch (type) {
            case ServiceType.EMAIL:
                // If API Key exists, use Real Adapter
                if (process.env.RESEND_API_KEY) {
                    return new ResendAdapter();
                }
                console.warn("[ServiceFactory] No RESEND_API_KEY found. Using MockAdapter for EMAIL.");
                return new MockAdapter(ServiceType.EMAIL);

            case ServiceType.TWITTER:
                if (process.env.TWITTER_ACCESS_TOKEN) {
                    return new TwitterAdapter();
                }
                // Fallback to Mock for development/demo purposes
                console.warn("[ServiceFactory] No TWITTER_ACCESS_TOKEN found. Using MockAdapter for TWITTER.");
                return new MockAdapter(ServiceType.TWITTER);

            case ServiceType.STRIPE:
                if (process.env.STRIPE_SECRET_KEY) {
                    return new StripeAdapter();
                }
                console.warn("[ServiceFactory] No STRIPE_SECRET_KEY found. Using MockAdapter for STRIPE.");
                return new MockAdapter(ServiceType.STRIPE);

            default:
                throw new Error(`Unsupported Service Type: ${type}`);
        }
    }
}
