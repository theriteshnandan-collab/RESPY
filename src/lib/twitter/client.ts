import { TwitterApi } from "twitter-api-v2";

// Initialize client with Bearer Token (read-only/search) or OAuth keys (write/DMs)
const twitterClient = process.env.TWITTER_BEARER_TOKEN
    ? new TwitterApi(process.env.TWITTER_BEARER_TOKEN)
    : null;

export const twitterRead = twitterClient ? twitterClient.readOnly : null;

// For DMs, we need full OAuth 1.0a or OAuth 2.0 user context.
// This is a simplified setup assuming the user puts in app-level keys for now
// or we just use the bearer for search.
const twitterWriteClient =
    process.env.TWITTER_API_KEY &&
        process.env.TWITTER_API_SECRET &&
        process.env.TWITTER_ACCESS_TOKEN &&
        process.env.TWITTER_ACCESS_SECRET
        ? new TwitterApi({
            appKey: process.env.TWITTER_API_KEY,
            appSecret: process.env.TWITTER_API_SECRET,
            accessToken: process.env.TWITTER_ACCESS_TOKEN,
            accessSecret: process.env.TWITTER_ACCESS_SECRET,
        })
        : null;

export const twitterWrite = twitterWriteClient ? twitterWriteClient.readWrite : null;

export async function searchTwitter(query: string) {
    if (!twitterRead) {
        console.warn("TWITTER_BEARER_TOKEN not found. Using mock data.");
        return { success: true, mocked: true };
    }

    try {
        // Note: 'recent' search requires Basic Tier ($100/mo) or higher
        // Free tier cannot search.
        const result = await twitterRead.v2.search(query, {
            "tweet.fields": ["created_at", "public_metrics", "author_id"],
            expansions: ["author_id"],
            "user.fields": ["description", "url", "username", "name"],
            max_results: 10,
        });

        const tweets = result.data.data || [];
        const users = result.includes?.users || [];

        const enrichedResults = tweets.map((tweet) => {
            const author = users.find((u) => u.id === tweet.author_id);
            return {
                text: tweet.text,
                author: author
                    ? {
                        name: author.name,
                        username: author.username,
                        bio: author.description,
                    }
                    : null,
                metrics: tweet.public_metrics,
                created_at: tweet.created_at,
            };
        });

        return { success: true, mocked: false, data: enrichedResults };
    } catch (error) {
        console.error("Twitter API Error:", error);
        return { success: false, error: (error as Error).message };
    }
}
