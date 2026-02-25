import { ExternalServiceAdapter, ServiceType, ExternalServicePayload } from "../adapter";

export class MockAdapter implements ExternalServiceAdapter {
    serviceType: ServiceType;

    constructor(type: ServiceType) {
        this.serviceType = type;
    }

    async connect(): Promise<boolean> {
        console.log(`[MockAdapter] Connected to ${this.serviceType}`);
        return true;
    }

    async send(payload: ExternalServicePayload): Promise<string> {
        console.log(`[MockAdapter] Sending to ${this.serviceType}:`, JSON.stringify(payload, null, 2));

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500));

        // Return a fake resource ID
        return `mock-${this.serviceType.toLowerCase()}-${Date.now()}`;
    }
}
