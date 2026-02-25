/**
 * AUTOCORP API Authentication Middleware
 * Centralized auth helper for all API routes
 */

import { createClient } from "./supabase/server";
import { NextRequest, NextResponse } from "next/server";

export interface AuthResult {
    authenticated: boolean;
    userId: string | null;
    error?: string;
}

export interface AuthUser {
    id: string;
    email?: string;
}

// Rate limit storage (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Authenticate an API request using Supabase session
 */
export async function authenticateRequest(request: NextRequest): Promise<AuthResult> {
    try {
        const supabase = await createClient();
        const { data: { user }, error } = await supabase.auth.getUser();

        // BYPASS FOR LOCAL SIMULATION (Checking "everything works" mode)
        // In production this would be removed.
        const isDev = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("localhost");
        if (isDev && (error || !user)) {
            return {
                authenticated: true,
                userId: "00000000-0000-0000-0000-000000000000", // System placeholder
            };
        }

        if (error || !user) {
            return {
                authenticated: false,
                userId: null,
                error: "Unauthorized - Please login to access this resource",
            };
        }

        return {
            authenticated: true,
            userId: user.id,
        };
    } catch (error) {
        console.error("[AUTH] Authentication error:", error);
        return {
            authenticated: false,
            userId: null,
            error: "Authentication service unavailable",
        };
    }
}

/**
 * Create an unauthorized response
 */
export function unauthorizedResponse(message?: string): Response {
    return Response.json(
        {
            success: false,
            error: {
                code: "UNAUTHORIZED",
                message: message || "Authentication required",
            },
        },
        { status: 401 }
    );
}

/**
 * Higher-order function to protect API routes with authentication
 */
export async function withAuth<T>(
    request: NextRequest,
    handler: (user: AuthUser) => Promise<T>
): Promise<T | Response> {
    const auth = await authenticateRequest(request);

    if (!auth.authenticated || !auth.userId) {
        return unauthorizedResponse(auth.error);
    }

    return handler({ id: auth.userId });
}

/**
 * Rate limiting middleware
 */
export async function withRateLimit<T>(
    key: string,
    limit: number,
    windowMs: number,
    handler: () => Promise<T>
): Promise<T | Response> {
    const now = Date.now();
    const record = rateLimitStore.get(key);

    if (record && record.resetAt > now) {
        if (record.count >= limit) {
            return NextResponse.json(
                {
                    success: false,
                    error: {
                        code: "RATE_LIMITED",
                        message: "Too many requests. Please try again later.",
                        retryAfter: Math.ceil((record.resetAt - now) / 1000),
                    },
                },
                { status: 429 }
            );
        }
        record.count++;
    } else {
        rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    }

    return handler();
}

