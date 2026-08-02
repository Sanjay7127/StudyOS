/**
 * Common Validation Schemas
 * Shared schemas used across multiple API routes
 */

import { z } from 'zod';

/**
 * UUID validation
 */
export const uuidSchema = z.string().uuid({ message: 'Invalid UUID format' });

/**
 * Pagination query parameters
 */
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * Date string validation (YYYY-MM-DD)
 */
export const dateStringSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  { message: 'Date must be in YYYY-MM-DD format' }
);

/**
 * Optional date string
 */
export const optionalDateSchema = dateStringSchema.optional();

/**
 * Time string validation (HH:MM)
 */
export const timeStringSchema = z.string().regex(
  /^\d{2}:\d{2}$/,
  { message: 'Time must be in HH:MM format' }
);

/**
 * Days range validation
 */
export const daysRangeSchema = z.coerce.number().int().min(1).max(365).default(7);

/**
 * Content limit validation
 */
export const contentLimitSchema = z.coerce.number().int().min(1).max(100).default(20);

/**
 * Priority validation
 */
export const prioritySchema = z.enum(['high', 'medium', 'low']);

/**
 * Status validation
 */
export const taskStatusSchema = z.enum(['pending', 'in_progress', 'completed', 'skipped']);

/**
 * Generic ID parameter
 */
export const idParamSchema = z.object({
  id: uuidSchema,
});

/**
 * Create standardized API response
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    total?: number;
    limit?: number;
    offset?: number;
  };
}

/**
 * Create success response
 */
export function successResponse<T>(data: T, meta?: ApiResponse['meta']): ApiResponse<T> {
  return {
    success: true,
    data,
    ...(meta ? { meta } : {}),
  };
}

/**
 * Create error response
 */
export function errorResponse(
  code: string,
  message: string,
  details?: unknown
): ApiResponse {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
}

/**
 * Standard error codes
 */
export const ErrorCodes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;
