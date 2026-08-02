/**
 * Rate Limiting
 * In-memory rate limiter for API protection
 */

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

// In-memory store (use Redis in production for multi-instance deployments)
const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup old records periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}, 60000); // Clean every minute

interface RateLimitConfig {
  /** Maximum requests allowed in window */
  limit: number;
  /** Window size in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * Check rate limit for an identifier
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = { limit: 100, windowMs: 60000 }
): RateLimitResult {
  const now = Date.now();
  const key = `ratelimit:${identifier}`;

  let record = rateLimitStore.get(key);

  // Create new record if doesn't exist or window expired
  if (!record || now > record.resetAt) {
    record = {
      count: 1,
      resetAt: now + config.windowMs,
    };
    rateLimitStore.set(key, record);

    return {
      success: true,
      limit: config.limit,
      remaining: config.limit - 1,
      resetAt: record.resetAt,
    };
  }

  // Increment count
  record.count++;

  // Check if over limit
  if (record.count > config.limit) {
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      resetAt: record.resetAt,
    };
  }

  return {
    success: true,
    limit: config.limit,
    remaining: config.limit - record.count,
    resetAt: record.resetAt,
  };
}

/**
 * Rate limit configurations for different endpoints
 */
export const RATE_LIMITS = {
  // Standard API endpoints
  api: { limit: 100, windowMs: 60000 }, // 100 requests per minute

  // Auth endpoints (stricter)
  auth: { limit: 10, windowMs: 60000 }, // 10 requests per minute

  // AI endpoints (expensive operations)
  ai: { limit: 20, windowMs: 60000 }, // 20 requests per minute

  // Upload endpoints
  upload: { limit: 10, windowMs: 60000 }, // 10 uploads per minute

  // Chat endpoints
  chat: { limit: 30, windowMs: 60000 }, // 30 messages per minute
} as const;

/**
 * Create rate limit identifier from request
 */
export function getRateLimitIdentifier(
  userId?: string,
  ip?: string,
  endpoint?: string
): string {
  // Prefer user ID, fall back to IP
  const identifier = userId || ip || 'anonymous';
  return endpoint ? `${endpoint}:${identifier}` : identifier;
}

/**
 * Get rate limit headers for response
 */
export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': Math.ceil(result.resetAt / 1000).toString(),
  };
}
