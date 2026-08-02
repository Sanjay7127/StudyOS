/**
 * Validation Middleware
 * Utilities for validating API requests
 */

import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError, ZodSchema } from 'zod';
import { ErrorCodes, errorResponse } from './schemas/common';

/**
 * Parse and validate request body with Zod schema
 */
export async function validateBody<T extends ZodSchema>(
  request: NextRequest,
  schema: T
): Promise<{ success: true; data: z.infer<T> } | { success: false; error: NextResponse }> {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return {
        success: false,
        error: NextResponse.json(
          errorResponse(
            ErrorCodes.VALIDATION_ERROR,
            'Invalid request body',
            formatZodError(result.error)
          ),
          { status: 400 }
        ),
      };
    }

    return { success: true, data: result.data };
  } catch {
    return {
      success: false,
      error: NextResponse.json(
        errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid JSON in request body'),
        { status: 400 }
      ),
    };
  }
}

/**
 * Parse and validate query parameters with Zod schema
 */
export function validateQuery<T extends ZodSchema>(
  request: NextRequest,
  schema: T
): { success: true; data: z.infer<T> } | { success: false; error: NextResponse } {
  const params: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  const result = schema.safeParse(params);

  if (!result.success) {
    return {
      success: false,
      error: NextResponse.json(
        errorResponse(
          ErrorCodes.VALIDATION_ERROR,
          'Invalid query parameters',
          formatZodError(result.error)
        ),
        { status: 400 }
      ),
    };
  }

  return { success: true, data: result.data };
}

/**
 * Format Zod validation errors for API response
 */
function formatZodError(error: ZodError): Record<string, string[]> {
  const formatted: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const path = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!formatted[path]) {
      formatted[path] = [];
    }
    formatted[path].push(issue.message);
  }

  return formatted;
}

/**
 * Create unauthorized response
 */
export function unauthorizedResponse(): NextResponse {
  return NextResponse.json(
    errorResponse(ErrorCodes.UNAUTHORIZED, 'Authentication required'),
    { status: 401 }
  );
}

/**
 * Create forbidden response
 */
export function forbiddenResponse(message = 'Access denied'): NextResponse {
  return NextResponse.json(
    errorResponse(ErrorCodes.FORBIDDEN, message),
    { status: 403 }
  );
}

/**
 * Create not found response
 */
export function notFoundResponse(resource = 'Resource'): NextResponse {
  return NextResponse.json(
    errorResponse(ErrorCodes.NOT_FOUND, `${resource} not found`),
    { status: 404 }
  );
}

/**
 * Rate limit result type
 */
interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * Create rate limited response with standard headers
 */
export function rateLimitedResponse(
  retryAfter?: number,
  rateLimitInfo?: RateLimitInfo
): NextResponse {
  const headers: HeadersInit = {};
  if (retryAfter) {
    headers['Retry-After'] = retryAfter.toString();
  }
  if (rateLimitInfo) {
    headers['X-RateLimit-Limit'] = rateLimitInfo.limit.toString();
    headers['X-RateLimit-Remaining'] = '0';
    headers['X-RateLimit-Reset'] = Math.ceil(rateLimitInfo.resetAt / 1000).toString();
  }

  return NextResponse.json(
    errorResponse(ErrorCodes.RATE_LIMITED, 'Too many requests'),
    { status: 429, headers }
  );
}

/**
 * Add rate limit headers to a response
 */
export function withRateLimitHeaders(
  response: NextResponse,
  rateLimitInfo: RateLimitInfo
): NextResponse {
  response.headers.set('X-RateLimit-Limit', rateLimitInfo.limit.toString());
  response.headers.set('X-RateLimit-Remaining', rateLimitInfo.remaining.toString());
  response.headers.set('X-RateLimit-Reset', Math.ceil(rateLimitInfo.resetAt / 1000).toString());
  return response;
}

/**
 * Create internal error response
 */
export function internalErrorResponse(message = 'Internal server error'): NextResponse {
  return NextResponse.json(
    errorResponse(ErrorCodes.INTERNAL_ERROR, message),
    { status: 500 }
  );
}

/**
 * Validate content length
 */
export function checkContentLength(
  request: NextRequest,
  maxBytes: number
): NextResponse | null {
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > maxBytes) {
    return NextResponse.json(
      errorResponse(
        ErrorCodes.VALIDATION_ERROR,
        `Request body too large. Maximum size is ${Math.round(maxBytes / 1024)}KB`
      ),
      { status: 413 }
    );
  }
  return null;
}

/**
 * Maximum request body sizes
 */
export const MAX_BODY_SIZE = {
  DEFAULT: 100 * 1024, // 100KB
  CHAT: 50 * 1024, // 50KB
  UPLOAD: 10 * 1024 * 1024, // 10MB (handled by Next.js)
} as const;
