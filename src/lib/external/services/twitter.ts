import { TwitterApi } from 'twitter-api-v2';
import { ExternalServiceAdapter, ServiceType, ExternalServicePayload } from "../adapter";

export class TwitterAdapter implements ExternalServiceAdapter {
    serviceType = ServiceType.TWITTER;
    private client: TwitterApi | null = null;

    constructor() {
        const appKey = process.env.TWITTER_APP_KEY;
        const appSecret = process.env.TWITTER_APP_SECRET;
        const accessToken = process.env.TWITTER_ACCESS_TOKEN;
        const accessSecret = process.env.TWITTER_ACCESS_SECRET;

        // Initialize only if keys are present
        if (appKey && appSecret && accessToken && accessSecret) {
            this.client = new TwitterApi({
                appKey,
                appSecret,
                accessToken,
                accessSecret,
            });
        }
    }

    async connect(): Promise<boolean> {
        return !!this.client;
    }

    async send(payload: ExternalServicePayload): Promise<string> {
        if (!this.client) {
            throw new Error("Twitter Client not initialized (Missing API Keys)");
        }

        // Twitter payload usually just has 'text' or 'body'
        // We accept 'body' as the tweet content for consistency with Email
        const tweetText = payload.body || payload.text;

        if (!tweetText) {
            throw new Error("Missing tweet content (body)");
        }

        try {
            const response = await this.client.v2.tweet(tweetText);

            if (response.errors) {
                console.error("Twitter API Errors:", response.errors);
                throw new Error("Failed to post tweet: " + JSON.stringify(response.errors));
            }

            return response.data.id;
        } catch (error) {
            console.error("Twitter API Exception:", error);
            throw error;
        }
    }
}
