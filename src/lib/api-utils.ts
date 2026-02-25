/**
 * AUTOCORP API Utilities
 * Error handling, logging, rate limiting, and validation
 */

// ============================================
// API Response Helpers
// ============================================
export interface ApiError {
    code: string;
    message: string;
    details?: any;
}

export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: ApiError;
    meta?: {
        timestamp: string;
        requestId: string;
        duration?: number;
    };
}

export function successResponse<T>(data: T, requestId?: string): Response {
    const response: ApiResponse<T> = {
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            requestId: requestId || generateRequestId(),
        },
    };
    return Response.json(response, { status: 200 });
}

export function errorResponse(
    code: string,
    message: string,
    status: number = 500,
    details?: any
): Response {
    const response: ApiResponse = {
        success: false,
        error: { code, message, details },
        meta: {
            timestamp: new Date().toISOString(),
            requestId: generateRequestId(),
        },
    };

    // Log all errors
    console.error(`[API_ERROR] ${code}: ${message}`, details);

    return Response.json(response, { status });
}

// Common error responses
export const Errors = {
    badRequest: (message: string, details?: any) =>
        errorResponse("BAD_REQUEST", message, 400, details),

    unauthorized: (message = "Authentication required") =>
        errorResponse("UNAUTHORIZED", message, 401),

    forbidden: (message = "Access denied") =>
        errorResponse("FORBIDDEN", message, 403),

    notFound: (resource: string) =>
        errorResponse("NOT_FOUND", `${resource} not found`, 404),

    rateLimit: () =>
        errorResponse("RATE_LIMIT", "Too many requests. Please try again later.", 429),

    internal: (error: Error) =>
        errorResponse("INTERNAL_ERROR", "An unexpected error occurred", 500, {
            message: error.message,
            stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
        }),
};

// ============================================
// Request ID Generator
// ============================================
function generateRequestId(): string {
    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ============================================
// Rate Limiting (In-Memory)
// ============================================
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
    identifier: string,
    maxRequests: number = 100,
    windowMs: number = 60000
): boolean {
    const now = Date.now();
    const record = rateLimitStore.get(identifier);

    if (!record || record.resetAt < now) {
        // New window
        rateLimitStore.set(identifier, { count: 1, resetAt: now + windowMs });
        return true;
    }

    if (record.count >= maxRequests) {
        return false;
    }

    record.count++;
    return true;
}

// Clean up expired rate limit entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitStore.entries()) {
        if (value.resetAt < now) {
            rateLimitStore.delete(key);
        }
    }
}, 60000);

// ============================================
// Request Validation
// ============================================
export interface ValidationRule {
    required?: boolean;
    type?: "string" | "number" | "boolean" | "object" | "array";
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean | string;
}

export function validateRequest(
    body: Record<string, any>,
    schema: Record<string, ValidationRule>
): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const [field, rules] of Object.entries(schema)) {
        const value = body[field];

        // Required check
        if (rules.required && (value === undefined || value === null || value === "")) {
            errors.push(`${field} is required`);
            continue;
        }

        if (value === undefined || value === null) continue;

        // Type check
        if (rules.type) {
            const actualType = Array.isArray(value) ? "array" : typeof value;
            if (actualType !== rules.type) {
                errors.push(`${field} must be of type ${rules.type}`);
            }
        }

        // String length
        if (typeof value === "string") {
            if (rules.minLength && value.length < rules.minLength) {
                errors.push(`${field} must be at least ${rules.minLength} characters`);
            }
            if (rules.maxLength && value.length > rules.maxLength) {
                errors.push(`${field} must be at most ${rules.maxLength} characters`);
            }
            if (rules.pattern && !rules.pattern.test(value)) {
                errors.push(`${field} has invalid format`);
            }
        }

        // Number range
        if (typeof value === "number") {
            if (rules.min !== undefined && value < rules.min) {
                errors.push(`${field} must be at least ${rules.min}`);
            }
            if (rules.max !== undefined && value > rules.max) {
                errors.push(`${field} must be at most ${rules.max}`);
            }
        }

        // Custom validation
        if (rules.custom) {
            const result = rules.custom(value);
            if (result !== true) {
                errors.push(typeof result === "string" ? result : `${field} is invalid`);
            }
        }
    }

    return { valid: errors.length === 0, errors };
}

// ============================================
// Request Logger
// ============================================
export function logRequest(
    method: string,
    path: string,
    status: number,
    durationMs: number,
    userId?: string
): void {
    const level = status >= 500 ? "ERROR" : status >= 400 ? "WARN" : "INFO";
    console.log(
        `[${level}] ${method} ${path} → ${status} (${durationMs}ms)${userId ? ` [user:${userId.slice(0, 8)}]` : ""}`
    );
}

// ============================================
// API Handler Wrapper
// ============================================
export function withApiHandler<T>(
    handler: (request: Request, context?: any) => Promise<T>
) {
    return async (request: Request, context?: any): Promise<Response> => {
        const startTime = Date.now();
        const url = new URL(request.url);

        try {
            // Get client IP for rate limiting
            const ip = request.headers.get("x-forwarded-for") || "anonymous";

            // Check rate limit
            if (!checkRateLimit(ip)) {
                return Errors.rateLimit();
            }

            // Execute handler
            const result = await handler(request, context);

            // Log successful request
            logRequest(request.method, url.pathname, 200, Date.now() - startTime);

            // If handler returns Response, use it directly
            if (result instanceof Response) {
                return result;
            }

            // Otherwise wrap in success response
            return successResponse(result);
        } catch (error) {
            logRequest(request.method, url.pathname, 500, Date.now() - startTime);
            return Errors.internal(error as Error);
        }
    };
}
