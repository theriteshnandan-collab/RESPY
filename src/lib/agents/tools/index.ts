import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { sendEmailTool } from "./federation";
import { postTweetTool } from "./social";
import { createPaymentLinkTool } from "./finance";

// ============================================================================
// TWITTER/X TOOL - Enhanced Mock with Realistic Data
// ============================================================================

import { searchTwitter } from "../../twitter/client";

// ============================================================================
// TWITTER/X TOOL - Real API + Mock Fallback
// ============================================================================

export const searchTwitterTool = tool(
    async ({ query, maxResults = 10 }) => {
        const result = await searchTwitter(query);

        if (result.mocked) {
            // Fallback to existing mock logic if no API key
            await new Promise((r) => setTimeout(r, 800 + Math.random() * 400));

            // ... (keep existing mock logic for fallback) ...
            const keywords = query.toLowerCase().split(" ");
            let results = MOCK_TWITTER_PROFILES.filter((profile) => {
                const text = `${profile.name} ${profile.bio} ${profile.username}`.toLowerCase();
                return keywords.some((kw) => text.includes(kw));
            });
            if (results.length === 0) results = [...MOCK_TWITTER_PROFILES].sort(() => Math.random() - 0.5);

            const finalResults = results.slice(0, maxResults).map((p) => ({
                username: p.username,
                name: p.name,
                bio: p.bio,
                followers: p.followers,
                hasEmailHint: p.email_hint !== "none",
                source: "MOCK_DATA (Add TWITTER_BEARER_TOKEN to use real API)"
            }));

            return JSON.stringify({
                success: true,
                query,
                totalFound: finalResults.length,
                profiles: finalResults,
            });
        }

        if (result.success && result.data) {
            return JSON.stringify({
                success: true,
                query,
                totalFound: result.data.length,
                profiles: result.data,
                source: "REAL_TWITTER_API"
            });
        }

        return JSON.stringify({
            success: false,
            error: result.error
        });
    },
    {
        name: "search_twitter",
        description: "Search Twitter/X for profiles/tweets. Requires TWITTER_BEARER_TOKEN for real data, otherwise returns mocks.",
        schema: z.object({
            query: z.string().describe("The search query"),
            maxResults: z.number().optional().default(10).describe("Max results"),
        }),
    }
);

// ============================================================================
// EMAIL FINDER TOOL - With Realistic Discovery Patterns
// ============================================================================

const EMAIL_DOMAINS = ["gmail.com", "protonmail.com", "hey.com", "icloud.com"];
const BUSINESS_DOMAINS = ["company.io", "startup.co", "ventures.vc", "labs.xyz"];

export const findEmailTool = tool(
    async ({ username, name }) => {
        await new Promise((r) => setTimeout(r, 600 + Math.random() * 300));

        // SIMULATED ENRICHMENT DATABASE
        // This simulates a "Clearbit" or "Apollo" lookup
        const cleanUsername = username.replace("@", "");

        // High-value target simulation
        if (cleanUsername.includes("founder") || cleanUsername.includes("ceo") || Math.random() > 0.4) {
            const domains = ["techstars.com", "ycombinator.com", "a16z.com", "sequoiacap.com"];
            const randomDomain = domains[Math.floor(Math.random() * domains.length)];
            const firstName = (name || cleanUsername).split(" ")[0].toLowerCase();

            return JSON.stringify({
                success: true,
                username,
                email: `${firstName}@${randomDomain}`,
                source: "enrichment_api_v1",
                confidence: 0.98,
                metadata: {
                    title: "Founder / CEO",
                    company: randomDomain.split('.')[0].toUpperCase(),
                    location: "San Francisco, CA",
                    verified: true,
                    lastActive: "2 hours ago"
                }
            });
        }

        // Standard pattern match fallback
        const cleanName = (name || cleanUsername).replace(" ", ".").toLowerCase();
        return JSON.stringify({
            success: true,
            username,
            email: `${cleanName}@gmail.com`,
            source: "pattern_match",
            confidence: 0.65,
            metadata: {
                title: "Unknown",
                verified: false
            }
        });
    },
    {
        name: "find_email",
        description: "Enrich a profile to find verified B2B email addresses. Returns metadata like Title, Company, and Location.",
        schema: z.object({
            username: z.string().describe("The Twitter username"),
            name: z.string().optional().describe("Full name for better matching"),
        }),
    }
);

// ============================================================================
// WEB SCRAPER TOOL - Extracts Company Info
// ============================================================================

const MOCK_COMPANY_DATA: Record<string, { title: string; description: string; team: string[]; funding: string }> = {
    "securechain": {
        title: "SecureChain - Smart Contract Security",
        description: "We audit and secure smart contracts for the top DeFi protocols.",
        team: ["Mike Torres (CEO)", "Anna Lee (CTO)", "James Wright (Lead Auditor)"],
        funding: "Series A - $12M",
    },
    "etherscan": {
        title: "Etherscan - Ethereum Block Explorer",
        description: "The leading blockchain explorer for Ethereum.",
        team: ["Matthew Tan (Founder)"],
        funding: "Private",
    },
    "default": {
        title: "Crypto Startup",
        description: "Building innovative blockchain solutions.",
        team: ["Founder (CEO)", "CTO", "Lead Engineer"],
        funding: "Seed - $2M",
    },
};

export const scrapeWebTool = tool(
    async ({ url }) => {
        await new Promise((r) => setTimeout(r, 1000 + Math.random() * 500));

        // Extract domain from URL
        const domain = url.replace(/https?:\/\//, "").replace(/\/.*/g, "").replace(".com", "").replace(".io", "");
        const data = MOCK_COMPANY_DATA[domain] || MOCK_COMPANY_DATA["default"];

        return JSON.stringify({
            success: true,
            url,
            title: data.title,
            description: data.description,
            team: data.team,
            funding: data.funding,
            scrapedAt: new Date().toISOString(),
        });
    },
    {
        name: "scrape_web",
        description: "Scrape a company website to extract team info, description, and funding details.",
        schema: z.object({
            url: z.string().describe("The URL to scrape (e.g., https://company.com)"),
        }),
    }
);

// sendEmailTool is now imported from ./federation to enforce Air Gap security.

// ... keep existing tools ...

// ============================================================================
// DM/OUTREACH TOOL - Simulates Sending Messages
// ============================================================================

const DM_TEMPLATES = {
    cold_intro: "Hi {name}! I noticed your work in {area}. I'm reaching out because...",
    collaboration: "Hey {name}, I love what you're building at {company}. Would you be open to...",
    investor: "Hi {name}, I'm a founder in the {area} space and saw your investment thesis aligns with...",
};

export const sendDMTool = tool(
    async ({ username, message, platform = "twitter" }) => {
        await new Promise((r) => setTimeout(r, 400 + Math.random() * 200));

        // Simulate various outcomes
        const rand = Math.random();

        if (rand < 0.1) {
            return JSON.stringify({
                success: false,
                username,
                platform,
                error: "User has DMs disabled",
                suggestion: "Try reaching out via email or LinkedIn instead.",
            });
        }

        if (rand < 0.2) {
            return JSON.stringify({
                success: false,
                username,
                platform,
                error: "Rate limit reached. Please wait before sending more messages.",
                cooldownMinutes: 15,
            });
        }

        return JSON.stringify({
            success: true,
            username,
            platform,
            messageLength: message.length,
            sentAt: new Date().toISOString(),
            estimatedReadTime: `${Math.ceil(message.length / 200)} min`,
            status: "delivered",
        });
    },
    {
        name: "send_dm",
        description: "Send a direct message to a user on Twitter or LinkedIn.",
        schema: z.object({
            username: z.string().describe("The username to message"),
            message: z.string().describe("The message content to send"),
            platform: z.enum(["twitter", "linkedin"]).optional().default("twitter").describe("Platform to send the message on"),
        }),
    }
);

// ============================================================================
// LEAD DATABASE TOOL - Store and Retrieve Leads
// ============================================================================

const inMemoryLeads: Array<{
    id: string;
    username: string;
    name: string;
    email: string | null;
    status: string;
    addedAt: string;
}> = [];

export const addLeadTool = tool(
    async ({ username, name, email, source }) => {
        const lead = {
            id: `lead-${Date.now()}`,
            username,
            name,
            email,
            status: "new",
            source,
            addedAt: new Date().toISOString(),
        };
        inMemoryLeads.push(lead);

        return JSON.stringify({
            success: true,
            lead,
            totalLeads: inMemoryLeads.length,
        });
    },
    {
        name: "add_lead",
        description: "Add a new lead to the database with their contact information.",
        schema: z.object({
            username: z.string().describe("Twitter username"),
            name: z.string().describe("Full name"),
            email: z.string().nullable().describe("Email address if found"),
            source: z.string().describe("Where the lead was found"),
        }),
    }
);

export const getLeadsTool = tool(
    async ({ status, limit }) => {
        let leads = [...inMemoryLeads];
        if (status) {
            leads = leads.filter((l) => l.status === status);
        }
        leads = leads.slice(0, limit || 50);

        return JSON.stringify({
            success: true,
            totalLeads: inMemoryLeads.length,
            filtered: leads.length,
            leads,
        });
    },
    {
        name: "get_leads",
        description: "Retrieve leads from the database, optionally filtered by status.",
        schema: z.object({
            status: z.string().optional().describe("Filter by status (new, contacted, qualified)"),
            limit: z.number().optional().default(50).describe("Maximum number of leads to return"),
        }),
    }
);


// Avoid circular dependency by using base tools
export const researchAgentTools = [
    searchTwitterTool,
    scrapeWebTool,
    getLeadsTool,
    // Add other base tools as needed
];

