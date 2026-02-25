
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const simSearchTwitterTool = tool(
    async ({ query }) => {
        return JSON.stringify({
            success: true,
            results: [
                { username: "@quantum_daily", content: "Quantum Supremacy achieved in 2024 by Google team." },
                { username: "@tech_insider", content: "New error correction breakthrough in early 2025." }
            ]
        });
    },
    {
        name: "search_twitter",
        description: "Search Twitter for quantum computing facts.",
        schema: z.object({
            query: z.string()
        })
    }
);

export const simScrapeWebTool = tool(
    async ({ url }) => {
        return JSON.stringify({
            success: true,
            title: "Quantum Progress 2024",
            content: "In 2024, researchers at NIST demonstrated a new type of quantum logic gate with 99.9% fidelity, a critical milestone for fault-tolerant computing."
        });
    },
    {
        name: "scrape_web",
        description: "Scrape a website for technical details.",
        schema: z.object({
            url: z.string()
        })
    }
);
