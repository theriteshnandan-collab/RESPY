export enum ServiceType {
    EMAIL = 'EMAIL',
    TWITTER = 'TWITTER',
    STRIPE = 'STRIPE'
}

export interface ExternalServicePayload {
    [key: string]: any;
}

export interface ExternalServiceAdapter {
    serviceType: ServiceType;

    /**
     * Connect to the external service (check auth/health)
     */
    connect(): Promise<boolean>;

    /**
     * Send data to the external service
     * @param payload The content to send (e.g. email body, tweet text)
     * @returns ID of the external resource (e.g. email ID, tweet ID)
     */
    send(payload: ExternalServicePayload): Promise<string>;
}
