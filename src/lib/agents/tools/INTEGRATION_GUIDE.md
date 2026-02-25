
# 🔌 How to Connect Real APIs

Currently, AUTOCORP uses **Mock Tools** to simulate agent behavior without costing you money. 
Here is how to swap them for **Real APIs** (e.g., X/Twitter).

## 1. Get Your API Keys
You need developer accounts for the services you want to access.
- **Twitter/X**: [developer.twitter.com](https://developer.twitter.com) (Requires Basic Tier ~$100/mo for read access)
- **Email Finding**: [Hunter.io](https://hunter.io) or [Apollo.io](https://apollo.io)
- **Web Scraping**: [Firecrawl](https://firecrawl.dev) or [Browsingless](https://browsingless.io)

Add them to `.env.local`:
```bash
# Real API Keys
TWITTER_BEARER_TOKEN=AAAAAAAAAAAAAAAAAAAA...
HUNTER_API_KEY=...
FIRECRAWL_API_KEY=...
```

## 2. Update the Tool Code
Modify `src/lib/agents/tools/index.ts`.

### Example: Real Twitter Search
Replace the mock `searchTwitterTool` with this:

```typescript
export const searchTwitterTool = tool(
  async ({ query, maxResults = 10 }) => {
    // 1. Get the Key
    const token = process.env.TWITTER_BEARER_TOKEN;
    if (!token) throw new Error("Missing TWITTER_BEARER_TOKEN");

    // 2. Make the Real Request
    const response = await fetch(
      `https://api.twitter.com/2/users/by/username/${query}`, 
      {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );

    const data = await response.json();

    // 3. Return the Real Data
    return JSON.stringify({
      success: true,
      data: data
    });
  },
  {
    name: "search_twitter",
    description: "Search for real users on X/Twitter.",
    schema: z.object({ query: z.string() })
  }
);
```

## 3. The Flow
1. **Agent Thinks**: "I need to check @elonmusk's latest tweet."
2. **Server Executes**: The `searchTwitterTool` function runs on your backend.
3. **HTTP Request**: Your server sends a `GET` request to `api.twitter.com`.
4. **Response**: Twitter sends back JSON data.
5. **Agent Reads**: The agent reads the JSON and decides what to do next.
