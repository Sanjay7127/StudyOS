/**
 * Learning API Validation Schemas
 * Zod schemas for learning-related API routes
 */

import { z } from 'zod';
import { uuidSchema, dateStringSchema, daysRangeSchema, contentLimitSchema } from './common';

// ============================================================================
// ANALYTICS SCHEMAS
// ============================================================================

export const analyticsTypeSchema = z.enum(['summary', 'streak', 'sessions']).default('summary');

export const analyticsQuerySchema = z.object({
  type: analyticsTypeSchema,
  days: daysRangeSchema,
  limit: contentLimitSchema,
  endDate: dateStringSchema.optional(),
});

export const trackSessionSchema = z.object({
  action: z.enum(['start', 'end', 'track']),
  sessionId: uuidSchema.optional(),
  activityType: z.enum(['quiz', 'flashcard', 'chat', 'reading', 'review']).optional(),
  materialId: uuidSchema.optional(),
  durationSeconds: z.number().int().positive().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// ============================================================================
// FLASHCARD SCHEMAS
// ============================================================================

export const flashcardQuerySchema = z.object({
  type: z.enum(['due', 'deck', 'stats']).default('due'),
  deckId: uuidSchema.optional(),
  materialId: uuidSchema.optional(),
  limit: contentLimitSchema,
});

export const flashcardReviewSchema = z.object({
  action: z.literal('review'),
  cardId: uuidSchema,
  quality: z.number().int().min(0).max(5),
  responseTimeMs: z.number().int().positive().optional(),
});

export const flashcardBatchSchema = z.object({
  action: z.literal('batch'),
  reviews: z.array(z.object({
    cardId: uuidSchema,
    quality: z.number().int().min(0).max(5),
    responseTimeMs: z.number().int().positive().optional(),
  })).min(1).max(50),
});

export const flashcardBodySchema = z.discriminatedUnion('action', [
  flashcardReviewSchema,
  flashcardBatchSchema,
]);

// ============================================================================
// KNOWLEDGE GRAPH SCHEMAS
// ============================================================================

export const graphQuerySchema = z.object({
  materialId: uuidSchema.optional(),
  includeEdges: z.coerce.boolean().optional().default(true),
});

export const generateGraphSchema = z.object({
  materialId: uuidSchema,
  regenerate: z.boolean().optional().default(false),
});

export const updateNodeSchema = z.object({
  nodeId: uuidSchema,
  masteryLevel: z.number().min(0).max(1).optional(),
  importanceScore: z.number().min(0).max(1).optional(),
});

// ============================================================================
// PLANNER SCHEMAS
// ============================================================================

export const plannerQuerySchema = z.object({
  type: z.enum(['daily', 'weekly', 'tasks', 'preferences']).default('daily'),
  date: dateStringSchema.optional(),
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
});

export const generateTasksSchema = z.object({
  action: z.literal('generate'),
  date: dateStringSchema,
  preferences: z.object({
    availableHours: z.number().min(0.5).max(12).optional(),
    focusAreas: z.array(z.string()).optional(),
  }).optional(),
});

export const updateTaskSchema = z.object({
  taskId: uuidSchema,
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped']).optional(),
  completedAt: z.string().datetime().optional(),
});

export const updatePreferencesSchema = z.object({
  action: z.literal('preferences'),
  availableHoursPerDay: z.number().min(0.5).max(12).optional(),
  preferredStudyTimes: z.array(z.enum(['morning', 'afternoon', 'evening'])).optional(),
  examDate: dateStringSchema.optional().nullable(),
  revisionFrequency: z.enum(['daily', 'every_2_days', 'weekly']).optional(),
  notificationEnabled: z.boolean().optional(),
});

// ============================================================================
// RECOMMENDATIONS SCHEMAS
// ============================================================================

export const recommendationsQuerySchema = z.object({
  type: z.enum(['recommendations', 'readiness']).default('recommendations'),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

export const refreshRecommendationsSchema = z.object({
  includeAI: z.boolean().optional().default(true),
});

export const markRecommendationSchema = z.object({
  recommendationId: uuidSchema,
});

// ============================================================================
// WEAKNESS SCHEMAS
// ============================================================================

export const weaknessQuerySchema = z.object({
  type: z.enum(['list', 'report']).default('list'),
  includeResolved: z.coerce.boolean().optional().default(false),
});

export const detectWeaknessSchema = z.object({
  action: z.literal('detect'),
  quizAttemptId: uuidSchema.optional(),
  chatSessionId: uuidSchema.optional(),
});

export const resolveWeaknessSchema = z.object({
  weaknessId: uuidSchema,
  resolved: z.boolean(),
});
