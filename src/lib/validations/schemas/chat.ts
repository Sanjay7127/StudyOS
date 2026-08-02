/**
 * Chat API Validation Schemas
 * Zod schemas for RAG chat API routes
 */

import { z } from 'zod';
import { uuidSchema } from './common';

// ============================================================================
// CHAT SCHEMAS
// ============================================================================

export const chatMessageSchema = z.object({
  materialId: uuidSchema,
  message: z.string().min(1).max(4000, {
    message: 'Message must be between 1 and 4000 characters',
  }),
  sessionId: uuidSchema.optional(),
  context: z.object({
    previousMessages: z.array(z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string(),
    })).max(20).optional(),
    focusTopics: z.array(z.string()).max(10).optional(),
  }).optional(),
  options: z.object({
    streaming: z.boolean().optional().default(true),
    includeFollowUps: z.boolean().optional().default(true),
    maxTokens: z.number().int().min(100).max(4000).optional().default(1000),
  }).optional(),
});

export const chatSessionSchema = z.object({
  materialId: uuidSchema,
  title: z.string().min(1).max(200).optional(),
});

export const chatHistoryQuerySchema = z.object({
  materialId: uuidSchema.optional(),
  sessionId: uuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

// ============================================================================
// RESPONSE TYPES
// ============================================================================

export interface ChatResponse {
  answer: string;
  citations: Array<{
    content: string;
    chunkId: string;
    relevanceScore: number;
  }>;
  followUpQuestions?: string[];
  sessionId: string;
  tokensUsed?: number;
}

export interface StreamChunk {
  type: 'content' | 'citation' | 'followup' | 'done' | 'error';
  content?: string;
  citation?: {
    content: string;
    chunkId: string;
  };
  followUp?: string;
  error?: string;
}
