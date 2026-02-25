/**
 * AUTOCORP Reliability Patterns
 * RetryPolicy, CircuitBreaker, RateLimiter, Timeout
 */

// ============================================
// RETRY POLICY
// ============================================

export interface RetryConfig {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    retryableErrors?: string[];
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxAttempts: 3,
    baseDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
};

/**
 * Execute a function with exponential backoff retry
 */
export async function withRetry<T>(
    fn: () => Promise<T>,
    config: Partial<RetryConfig> = {}
): Promise<T> {
    const cfg = { ...DEFAULT_RETRY_CONFIG, ...config };
    let lastError: Error | null = null;
    let delay = cfg.baseDelayMs;

    for (let attempt = 1; attempt <= cfg.maxAttempts; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error as Error;

            // Check if error is retryable
            if (cfg.retryableErrors && !cfg.retryableErrors.some((e) => lastError?.message.includes(e))) {
                throw lastError;
            }

            if (attempt < cfg.maxAttempts) {
                console.log(`[Retry] Attempt ${attempt}/${cfg.maxAttempts} failed, retrying in ${delay}ms...`);
                await sleep(delay);
                delay = Math.min(delay * cfg.backoffMultiplier, cfg.maxDelayMs);
            }
        }
    }

    throw lastError;
}

// ============================================
// CIRCUIT BREAKER
// ============================================

type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

interface CircuitBreakerConfig {
    failureThreshold: number;
    successThreshold: number;
    timeout: number; // ms before attempting to close circuit
}

const DEFAULT_CIRCUIT_CONFIG: CircuitBreakerConfig = {
    failureThreshold: 5,
    successThreshold: 2,
    timeout: 30000,
};

export class CircuitBreaker {
    private state: CircuitState = "CLOSED";
    private failures = 0;
    private successes = 0;
    private lastFailureTime?: Date;
    private config: CircuitBreakerConfig;
    private name: string;

    constructor(name: string, config: Partial<CircuitBreakerConfig> = {}) {
        this.name = name;
        this.config = { ...DEFAULT_CIRCUIT_CONFIG, ...config };
    }

    async execute<T>(fn: () => Promise<T>): Promise<T> {
        // Check circuit state
        if (this.state === "OPEN") {
            if (this.shouldAttemptReset()) {
                this.state = "HALF_OPEN";
                console.log(`[CircuitBreaker:${this.name}] Attempting reset (HALF_OPEN)`);
            } else {
                throw new Error(`Circuit is OPEN for ${this.name}`);
            }
        }

        try {
            const result = await fn();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    private onSuccess(): void {
        this.failures = 0;

        if (this.state === "HALF_OPEN") {
            this.successes++;
            if (this.successes >= this.config.successThreshold) {
                this.state = "CLOSED";
                this.successes = 0;
                console.log(`[CircuitBreaker:${this.name}] Circuit CLOSED`);
            }
        }
    }

    private onFailure(): void {
        this.failures++;
        this.successes = 0;
        this.lastFailureTime = new Date();

        if (this.state === "HALF_OPEN" || this.failures >= this.config.failureThreshold) {
            this.state = "OPEN";
            console.log(`[CircuitBreaker:${this.name}] Circuit OPEN after ${this.failures} failures`);
        }
    }

    private shouldAttemptReset(): boolean {
        if (!this.lastFailureTime) return true;
        return Date.now() - this.lastFailureTime.getTime() >= this.config.timeout;
    }

    getState(): CircuitState {
        return this.state;
    }

    reset(): void {
        this.state = "CLOSED";
        this.failures = 0;
        this.successes = 0;
    }
}

// ============================================
// RATE LIMITER (Token Bucket)
// ============================================

interface RateLimitConfig {
    tokensPerInterval: number;
    interval: number; // ms
    maxBurst: number;
}

const DEFAULT_RATE_LIMIT: RateLimitConfig = {
    tokensPerInterval: 10,
    interval: 1000,
    maxBurst: 20,
};

export class RateLimiter {
    private tokens: number;
    private lastRefill: number;
    private config: RateLimitConfig;
    private name: string;

    constructor(name: string, config: Partial<RateLimitConfig> = {}) {
        this.name = name;
        this.config = { ...DEFAULT_RATE_LIMIT, ...config };
        this.tokens = this.config.maxBurst;
        this.lastRefill = Date.now();
    }

    private refill(): void {
        const now = Date.now();
        const elapsed = now - this.lastRefill;
        const tokensToAdd = (elapsed / this.config.interval) * this.config.tokensPerInterval;

        this.tokens = Math.min(this.config.maxBurst, this.tokens + tokensToAdd);
        this.lastRefill = now;
    }

    async acquire(tokens = 1): Promise<boolean> {
        this.refill();

        if (this.tokens >= tokens) {
            this.tokens -= tokens;
            return true;
        }

        return false;
    }

    async waitForToken(tokens = 1, maxWaitMs = 5000): Promise<boolean> {
        const startTime = Date.now();

        while (Date.now() - startTime < maxWaitMs) {
            if (await this.acquire(tokens)) {
                return true;
            }
            await sleep(100);
        }

        return false;
    }

    getAvailableTokens(): number {
        this.refill();
        return Math.floor(this.tokens);
    }
}

// ============================================
// TIMEOUT WRAPPER
// ============================================

export class TimeoutError extends Error {
    constructor(message: string, public readonly timeoutMs: number) {
        super(message);
        this.name = "TimeoutError";
    }
}

export async function withTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number,
    abortController?: AbortController
): Promise<T> {
    const controller = abortController || new AbortController();

    const timeoutId = setTimeout(() => {
        controller.abort();
    }, timeoutMs);

    try {
        const result = await Promise.race([
            fn(),
            new Promise<never>((_, reject) => {
                controller.signal.addEventListener("abort", () => {
                    reject(new TimeoutError(`Operation timed out after ${timeoutMs}ms`, timeoutMs));
                });
            }),
        ]);

        clearTimeout(timeoutId);
        return result;
    } catch (error) {
        clearTimeout(timeoutId);
        throw error;
    }
}

// ============================================
// UTILITY
// ============================================

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================
// CIRCUIT BREAKER REGISTRY
// ============================================

const circuitBreakers: Map<string, CircuitBreaker> = new Map();
const rateLimiters: Map<string, RateLimiter> = new Map();

export function getCircuitBreaker(name: string, config?: Partial<CircuitBreakerConfig>): CircuitBreaker {
    if (!circuitBreakers.has(name)) {
        circuitBreakers.set(name, new CircuitBreaker(name, config));
    }
    return circuitBreakers.get(name)!;
}

export function getRateLimiter(name: string, config?: Partial<RateLimitConfig>): RateLimiter {
    if (!rateLimiters.has(name)) {
        rateLimiters.set(name, new RateLimiter(name, config));
    }
    return rateLimiters.get(name)!;
}
