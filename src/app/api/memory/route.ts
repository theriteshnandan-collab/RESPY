import { NextRequest, NextResponse } from "next/server";
import { memoryService } from "@/lib/memory/MemoryService";
import { authenticateRequest, unauthorizedResponse } from "@/lib/api-auth";
import { checkRateLimit, Errors } from "@/lib/api-utils";

/**
 * POST /api/memory
 * Memory store/search/list/delete operations
 * PROTECTED ROUTE - Requires authentication
 */
export async function POST(request: NextRequest) {
    // Authentication check
    const auth = await authenticateRequest(request);
    if (!auth.authenticated) {
        return unauthorizedResponse(auth.error);
    }

    // Rate limiting (50 memory ops per minute)
    if (!checkRateLimit(`memory:${auth.userId}`, 50, 60000)) {
        return Errors.rateLimit();
    }

    try {
        const body = await request.json();
        const { action, agentId, content, query, metadata, memoryId, limit, threshold } = body;

        switch (action) {
            case "store": {
                if (!agentId || !content) {
                    return NextResponse.json({ error: "agentId and content required" }, { status: 400 });
                }
                const memory = await memoryService.storeMemory(agentId, content, { ...metadata, userId: auth.userId });
                return NextResponse.json({ success: true, memory });
            }

            case "search": {
                if (!query) {
                    return NextResponse.json({ error: "query required" }, { status: 400 });
                }
                const memories = await memoryService.searchMemories(query, { agentId, limit, threshold });
                return NextResponse.json({ success: true, memories });
            }

            case "list": {
                if (!agentId) {
                    return NextResponse.json({ error: "agentId required" }, { status: 400 });
                }
                const memories = await memoryService.getAgentMemories(agentId, limit);
                return NextResponse.json({ success: true, memories });
            }

            case "delete": {
                if (!memoryId) {
                    return NextResponse.json({ error: "memoryId required" }, { status: 400 });
                }
                const deleted = await memoryService.deleteMemory(memoryId);
                return NextResponse.json({ success: deleted });
            }

            default:
                return NextResponse.json({ error: "Invalid action" }, { status: 400 });
        }
    } catch (error) {
        console.error("Memory API error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

