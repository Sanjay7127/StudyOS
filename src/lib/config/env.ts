/**
 * Environment Configuration Validation
 * Validates required environment variables at startup
 */

import { z } from 'zod';

/**
 * Schema for environment variables
 */
const envSchema = z.object({
  // Required: Supabase (New API Key System)
  NEXT_PUBLIC_SUPABASE_URL: z.string().url({
    message: 'NEXT_PUBLIC_SUPABASE_URL must be a valid URL',
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, {
    message: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required',
  }),
  // Optional: Server-side secret key for admin operations
  SUPABASE_SECRET_KEY: z.string().optional(),

  // Optional: AI Providers (at least one should be set for full functionality)
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_AI_API_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().url().optional(),

  // Optional: AI Configuration
  AI_PROVIDER: z.enum(['openai', 'anthropic', 'gemini', 'ollama']).optional(),
  AI_MODEL: z.string().optional(),
  AI_EMBEDDING_MODEL: z.string().optional(),

  // Optional: Logging
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional().default('info'),

  // Runtime
  NODE_ENV: z.enum(['development', 'production', 'test']).optional().default('development'),
});

/**
 * Validated environment configuration
 */
export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Validate environment variables
 * @throws Error if validation fails
 */
export function validateEnv(): EnvConfig {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.format();
    const errorMessages = Object.entries(errors)
      .filter(([key]) => key !== '_errors')
      .map(([key, value]) => {
        const err = value as { _errors?: string[] };
        return `  - ${key}: ${err._errors?.join(', ') || 'Invalid'}`;
      })
      .join('\n');

    throw new Error(
      `Environment validation failed:\n${errorMessages}\n\n` +
        'Please check your .env.local file and ensure all required variables are set.'
    );
  }

  return result.data;
}

/**
 * Check if any AI provider is configured
 */
export function hasAIProvider(): boolean {
  return !!(
    process.env.OPENAI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.OLLAMA_BASE_URL
  );
}

/**
 * Get the configured AI provider
 */
export function getAIProvider(): string {
  if (process.env.AI_PROVIDER) {
    return process.env.AI_PROVIDER;
  }

  // Auto-detect based on available keys
  if (process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.GOOGLE_AI_API_KEY) return 'gemini';
  if (process.env.OLLAMA_BASE_URL) return 'ollama';

  return 'openai'; // Default
}

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Check if running in development
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * Get Supabase configuration (New API Key System)
 */
export function getSupabaseConfig(): { url: string; publishableKey: string; secretKey?: string } {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  };
}
