/**
 * AUTOCORP Environment Variable Validation
 * Validates all required environment variables on startup
 */

interface EnvConfig {
    // Required
    GOOGLE_API_KEY: string;
    NEXT_PUBLIC_SUPABASE_URL: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY: string;

    // Optional with defaults
    NEXT_PUBLIC_BASE_URL?: string;

    // External services (optional)
    RESEND_API_KEY?: string;
    TWITTER_BEARER_TOKEN?: string;
    STRIPE_SECRET_KEY?: string;
    STRIPE_PUBLISHABLE_KEY?: string;
}

interface ValidationResult {
    valid: boolean;
    missing: string[];
    warnings: string[];
}

const REQUIRED_ENV_VARS = [
    "GOOGLE_API_KEY",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
];

const OPTIONAL_ENV_VARS = {
    "NEXT_PUBLIC_BASE_URL": "Defaults to http://localhost:3000",
    "RESEND_API_KEY": "Email sending will be mocked",
    "TWITTER_BEARER_TOKEN": "Twitter features will be mocked",
    "STRIPE_SECRET_KEY": "Payment features disabled",
    "STRIPE_PUBLISHABLE_KEY": "Payment features disabled",
};

/**
 * Validate all environment variables
 */
export function validateEnv(): ValidationResult {
    const missing: string[] = [];
    const warnings: string[] = [];

    // Check required vars
    for (const key of REQUIRED_ENV_VARS) {
        if (!process.env[key]) {
            missing.push(key);
        }
    }

    // Check optional vars and warn
    for (const [key, message] of Object.entries(OPTIONAL_ENV_VARS)) {
        if (!process.env[key]) {
            warnings.push(`${key}: ${message}`);
        }
    }

    return {
        valid: missing.length === 0,
        missing,
        warnings,
    };
}

/**
 * Log validation results
 */
export function logEnvValidation(): void {
    const result = validateEnv();

    console.log("\n🔐 AUTOCORP Environment Validation");
    console.log("=".repeat(50));

    if (result.valid) {
        console.log("✅ All required environment variables are set\n");
    } else {
        console.error("❌ Missing required environment variables:");
        result.missing.forEach(key => {
            console.error(`   - ${key}`);
        });
        console.error("\nAdd these to your .env.local file\n");
    }

    if (result.warnings.length > 0) {
        console.log("⚠️  Optional variables not set (features may be limited):");
        result.warnings.forEach(warning => {
            console.log(`   - ${warning}`);
        });
        console.log("");
    }
}

/**
 * Throw if required env vars are missing (for server startup)
 */
export function requireEnv(): void {
    const result = validateEnv();

    if (!result.valid) {
        throw new Error(
            `Missing required environment variables: ${result.missing.join(", ")}\n` +
            `Add these to your .env.local file.`
        );
    }
}

/**
 * Get a specific env var with type safety
 */
export function getEnv<K extends keyof EnvConfig>(key: K): EnvConfig[K] | undefined {
    return process.env[key] as EnvConfig[K] | undefined;
}

/**
 * Get a required env var or throw
 */
export function requireEnvVar<K extends keyof EnvConfig>(key: K): NonNullable<EnvConfig[K]> {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Required environment variable ${key} is not set`);
    }
    return value as NonNullable<EnvConfig[K]>;
}
