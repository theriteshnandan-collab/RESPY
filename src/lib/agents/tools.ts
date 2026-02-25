/**
 * AUTOCORP Real Agent Tools
 * 
 * These are actual tools that agents can use to interact with the real world.
 * Instead of just "thinking," agents can now take actions.
 */

// Tool Types
export interface ToolResult {
    success: boolean;
    data?: any;
    error?: string;
}

export interface ToolDefinition {
    name: string;
    description: string;
    parameters: Record<string, { type: string; description: string; required: boolean }>;
    execute: (params: any) => Promise<ToolResult>;
}

// ============================================
// TOOL: Web Scraper
// ============================================
export const webScraperTool: ToolDefinition = {
    name: "web_scraper",
    description: "Extracts text content from a webpage URL",
    parameters: {
        url: { type: "string", description: "The URL to scrape", required: true },
    },
    execute: async (params: { url: string }): Promise<ToolResult> => {
        try {
            // Use a simple fetch with Cheerio-like text extraction
            const response = await fetch(params.url, {
                headers: {
                    "User-Agent": "AUTOCORP-Agent/1.0",
                    "Accept": "text/html"
                }
            });

            if (!response.ok) {
                return { success: false, error: `HTTP ${response.status}` };
            }

            const html = await response.text();

            // Basic text extraction (remove HTML tags)
            const text = html
                .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
                .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
                .replace(/<[^>]+>/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 5000); // Limit to 5000 chars

            return { success: true, data: { text, url: params.url } };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    },
};

// ============================================
// TOOL: JSON API Caller
// ============================================
export const apiCallerTool: ToolDefinition = {
    name: "api_caller",
    description: "Makes HTTP requests to external APIs and returns JSON",
    parameters: {
        url: { type: "string", description: "The API endpoint URL", required: true },
        method: { type: "string", description: "HTTP method (GET, POST, etc.)", required: false },
        body: { type: "object", description: "Request body for POST/PUT", required: false },
        headers: { type: "object", description: "Custom headers", required: false },
    },
    execute: async (params: {
        url: string;
        method?: string;
        body?: object;
        headers?: Record<string, string>;
    }): Promise<ToolResult> => {
        try {
            const response = await fetch(params.url, {
                method: params.method || "GET",
                headers: {
                    "Content-Type": "application/json",
                    ...params.headers,
                },
                body: params.body ? JSON.stringify(params.body) : undefined,
            });

            const data = await response.json();
            return { success: true, data };
        } catch (error) {
            return { success: false, error: String(error) };
        }
    },
};

// ============================================
// TOOL: Lead Generator (Apollo-style)
// ============================================
export const leadGeneratorTool: ToolDefinition = {
    name: "lead_generator",
    description: "Generates mock leads for demo purposes (connect to Apollo/Hunter API for real data)",
    parameters: {
        query: { type: "string", description: "Search query for leads", required: true },
        count: { type: "number", description: "Number of leads to generate", required: false },
    },
    execute: async (params: { query: string; count?: number }): Promise<ToolResult> => {
        const count = params.count || 10;
        const domains = ["gmail.com", "company.io", "startup.co", "enterprise.com", "tech.dev"];
        const titles = ["CEO", "CTO", "VP of Sales", "Founder", "Director of Marketing", "Product Manager"];

        const leads = Array.from({ length: count }, (_, i) => ({
            id: `lead-${Date.now()}-${i}`,
            name: `Lead ${i + 1} for "${params.query}"`,
            email: `lead${i + 1}@${domains[i % domains.length]}`,
            title: titles[i % titles.length],
            company: `Company ${i + 1}`,
            linkedinUrl: `https://linkedin.com/in/lead${i + 1}`,
            relevanceScore: Math.floor(70 + Math.random() * 30),
        }));

        return { success: true, data: { query: params.query, leads, count: leads.length } };
    },
};

// ============================================
// TOOL: File Writer (for self-improvement)
// ============================================
export const fileWriterTool: ToolDefinition = {
    name: "file_writer",
    description: "Writes content to a file (DANGEROUS - only for CTO Bot)",
    parameters: {
        path: { type: "string", description: "Relative path to file", required: true },
        content: { type: "string", description: "Content to write", required: true },
    },
    execute: async (params: { path: string; content: string }): Promise<ToolResult> => {
        // NOTE: In a real implementation, this would use fs.writeFileSync
        // For now, we just return success to demonstrate the pattern
        console.log(`[FILE_WRITER] Would write to: ${params.path}`);
        console.log(`[FILE_WRITER] Content length: ${params.content.length} chars`);

        return {
            success: true,
            data: {
                path: params.path,
                written: true,
                size: params.content.length,
                message: "File write simulated (enable in production)"
            }
        };
    },
};

// ============================================
// TOOL: Calculator
// ============================================
export const calculatorTool: ToolDefinition = {
    name: "calculator",
    description: "Performs mathematical calculations",
    parameters: {
        expression: { type: "string", description: "Math expression to evaluate", required: true },
    },
    execute: async (params: { expression: string }): Promise<ToolResult> => {
        try {
            // Safe eval for basic math (no external code execution)
            const sanitized = params.expression.replace(/[^0-9+\-*/().%\s]/g, "");
            const result = Function(`"use strict"; return (${sanitized})`)();
            return { success: true, data: { expression: params.expression, result } };
        } catch (error) {
            return { success: false, error: "Invalid expression" };
        }
    },
};

// ============================================
// TOOL: Current Time
// ============================================
export const currentTimeTool: ToolDefinition = {
    name: "current_time",
    description: "Returns the current date and time",
    parameters: {},
    execute: async (): Promise<ToolResult> => {
        const now = new Date();
        return {
            success: true,
            data: {
                iso: now.toISOString(),
                unix: Math.floor(now.getTime() / 1000),
                human: now.toLocaleString(),
                dayOfWeek: now.toLocaleDateString("en-US", { weekday: "long" }),
            }
        };
    },
};

import { delegateTaskTool } from "./tools/swarm";
import { askPermissionTool } from "./tools/permission";
import { delegateTaskTool } from "./tools/swarm";
import { askPermissionTool } from "./tools/permission";
import { sendEmailTool } from "./tools/federation";
import { readCodebaseTool, runAuditTool, proposeChangeTool } from "./tools/architect";

// ============================================
// TOOL REGISTRY
// ============================================
export const AGENT_TOOLS: Record<string, ToolDefinition> = {
    web_scraper: webScraperTool,
    api_caller: apiCallerTool,
    lead_generator: leadGeneratorTool,
    file_writer: fileWriterTool,
    calculator: calculatorTool,
    current_time: currentTimeTool,
    delegate_task: delegateTaskTool,
    ask_permission: askPermissionTool,
    ask_permission: askPermissionTool,
    send_email: sendEmailTool,
    read_codebase: readCodebaseTool,
    run_audit: runAuditTool,
    propose_change: proposeChangeTool,
};

/**
 * Execute a tool by name with given parameters
 */
export async function executeTool(
    toolName: string,
    params: Record<string, any>
): Promise<ToolResult> {
    const tool = AGENT_TOOLS[toolName];

    if (!tool) {
        return { success: false, error: `Unknown tool: ${toolName}` };
    }

    // Validate required parameters
    for (const [paramName, paramDef] of Object.entries(tool.parameters)) {
        if (paramDef.required && params[paramName] === undefined) {
            return { success: false, error: `Missing required parameter: ${paramName}` };
        }
    }

    return tool.execute(params);
}

/**
 * Get tool definitions for Gemini function calling
 */
export function getToolDefinitions(): Array<{
    name: string;
    description: string;
    parameters: object;
}> {
    return Object.values(AGENT_TOOLS).map(tool => ({
        name: tool.name,
        description: tool.description,
        parameters: {
            type: "object",
            properties: Object.fromEntries(
                Object.entries(tool.parameters).map(([k, v]) => [
                    k,
                    { type: v.type, description: v.description }
                ])
            ),
            required: Object.entries(tool.parameters)
                .filter(([, v]) => v.required)
                .map(([k]) => k),
        },
    }));
}
