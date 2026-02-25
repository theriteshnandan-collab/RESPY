import { NextRequest, NextResponse } from "next/server";
import { createCTOBot } from "@/lib/agents/cto-bot";
import { authenticateRequest, unauthorizedResponse } from "@/lib/api-auth";
import { checkRateLimit, Errors } from "@/lib/api-utils";

/**
 * POST /api/cto
 * CTO Bot operations: analyze, optimize, generate, self-improve
 * PROTECTED ROUTE - Requires authentication
 */
export async function POST(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated) {
        return unauthorizedResponse(auth.error);
    }

    // Rate limiting (5 CTO ops per minute - expensive operations)
    if (!checkRateLimit(`cto:${auth.userId}`, 5, 60000)) {
        return Errors.rateLimit();
    }

    try {
        const body = await request.json();
        const { action, filePath, code, functionName, feature, context, projectPath } = body;

        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "GOOGLE_API_KEY not configured" }, { status: 500 });
        }

        const ctoBot = createCTOBot(apiKey);

        switch (action) {
            case "analyze": {
                if (!filePath) {
                    return NextResponse.json({ error: "filePath required" }, { status: 400 });
                }
                const analysis = await ctoBot.analyzeCode(filePath);
                return NextResponse.json({ success: true, analysis });
            }

            case "optimize": {
                if (!code || !functionName) {
                    return NextResponse.json({ error: "code and functionName required" }, { status: 400 });
                }
                const optimized = await ctoBot.optimizeFunction(code, functionName);
                return NextResponse.json({ success: true, optimized });
            }

            case "generate": {
                if (!feature) {
                    return NextResponse.json({ error: "feature required" }, { status: 400 });
                }
                const generated = await ctoBot.generateFeature(feature, context || "");
                return NextResponse.json({ success: true, generated });
            }

            case "self-improve": {
                const result = await ctoBot.selfImprove(projectPath || process.cwd());
                return NextResponse.json({ success: true, result });
            }

            default:
                return NextResponse.json({ error: "Invalid action" }, { status: 400 });
        }
    } catch (error) {
        console.error("CTO Bot API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

