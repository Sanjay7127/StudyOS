/**
 * Materials API Validation Schemas
 * Zod schemas for materials-related API routes
 */

import { z } from 'zod';
import { uuidSchema, paginationSchema } from './common';

// ============================================================================
// MATERIALS SCHEMAS
// ============================================================================

export const materialsQuerySchema = paginationSchema.extend({
  status: z.enum(['pending', 'processing', 'ready', 'failed']).optional(),
  sourceType: z.enum(['pdf', 'docx', 'txt', 'url', 'youtube']).optional(),
});

export const updateMaterialSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1).max(500).optional(),
});

export const deleteMaterialSchema = z.object({
  id: uuidSchema,
});

// ============================================================================
// UPLOAD SCHEMAS
// ============================================================================

export const uploadConfigSchema = z.object({
  generateQuiz: z.boolean().optional().default(false),
  generateFlashcards: z.boolean().optional().default(false),
  generateSummary: z.boolean().optional().default(true),
  quizQuestionCount: z.number().int().min(5).max(50).optional().default(10),
  flashcardCount: z.number().int().min(5).max(100).optional().default(20),
});

export const urlUploadSchema = z.object({
  url: z.string().url({ message: 'Invalid URL format' }),
  title: z.string().min(1).max(500).optional(),
  config: uploadConfigSchema.optional(),
});

// File upload constraints
export const FILE_CONSTRAINTS = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ] as const,
  allowedExtensions: ['.pdf', '.docx', '.txt'] as const,
};

// ============================================================================
// PROCESS SCHEMAS
// ============================================================================

export const processRequestSchema = z.object({
  materialId: uuidSchema,
  operations: z.array(z.enum(['extract', 'summarize', 'quiz', 'flashcards', 'graph'])).min(1),
  quizConfig: z.object({
    questionCount: z.number().int().min(5).max(50).default(10),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  }).optional(),
  flashcardConfig: z.object({
    cardCount: z.number().int().min(5).max(100).default(20),
  }).optional(),
});
