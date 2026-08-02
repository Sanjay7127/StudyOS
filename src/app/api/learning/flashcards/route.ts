/**
 * Flashcard Review API (SM-2)
 * GET: Get due flashcards or stats
 * POST: Submit review result
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  calculateSM2,
  calculateRetention,
  forecastReviews,
} from "@/lib/learning";
import type { SM2Quality, FlashcardStats } from "@/lib/learning/types";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, notFoundResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema, contentLimitSchema } from "@/lib/validations/schemas/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schema for GET
const flashcardGetQuerySchema = z.object({
  stats: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  deckId: uuidSchema.optional(),
  limit: contentLimitSchema,
});

// Body schema for POST
const flashcardReviewBodySchema = z.object({
  cardId: uuidSchema,
  quality: z.number().int().min(0).max(5),
});

/**
 * GET: Get due flashcards or stats
 */
export async function GET(request: NextRequest) {
  const flashcardsLogger = logger.child({ route: 'flashcards', method: 'GET' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate query parameters
    const validation = validateQuery(request, flashcardGetQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { stats, deckId, limit } = validation.data;

    if (stats) {
      // Get flashcard statistics
      const { data: allCards } = await supabase
        .from("flashcards")
        .select("id, ease_factor, next_review_at, last_reviewed_at, total_reviews, correct_reviews")
        .eq("user_id", user.id);

      const cards = allCards || [];
      const now = new Date();
      const today = now.toISOString().split("T")[0];

      const dueToday = cards.filter((c) => {
        if (!c.next_review_at) return true;
        return new Date(c.next_review_at) <= now;
      }).length;

      const reviewedToday = cards.filter((c) => {
        if (!c.last_reviewed_at) return false;
        return c.last_reviewed_at.split("T")[0] === today;
      }).length;

      const avgEaseFactor =
        cards.length > 0
          ? cards.reduce((sum, c) => sum + parseFloat(c.ease_factor), 0) / cards.length
          : 2.5;

      const totalReviews = cards.reduce((sum, c) => sum + (c.total_reviews || 0), 0);
      const correctReviews = cards.reduce((sum, c) => sum + (c.correct_reviews || 0), 0);
      const avgRetention = calculateRetention(totalReviews, correctReviews);

      const upcomingReviews = forecastReviews(
        cards.map((c) => ({ nextReviewAt: c.next_review_at })),
        7
      );

      const flashcardStats: FlashcardStats = {
        totalCards: cards.length,
        dueToday,
        reviewedToday,
        correctToday: 0, // Would need session tracking
        averageEaseFactor: Math.round(avgEaseFactor * 100) / 100,
        averageRetention: avgRetention,
        upcomingReviews,
      };

      return NextResponse.json(flashcardStats);
    }

    // Get due flashcards
    let query = supabase
      .from("flashcards")
      .select(`
        id,
        deck_id,
        front,
        back,
        topic,
        difficulty,
        hints,
        ease_factor,
        interval_days,
        repetitions,
        next_review_at,
        last_reviewed_at
      `)
      .eq("user_id", user.id)
      .or(`next_review_at.is.null,next_review_at.lte.${new Date().toISOString()}`)
      .order("next_review_at", { ascending: true, nullsFirst: true })
      .limit(limit);

    if (deckId) {
      query = query.eq("deck_id", deckId);
    }

    const { data: dueCards } = await query;

    return NextResponse.json({
      cards: dueCards || [],
      count: dueCards?.length || 0,
    });
  } catch (error) {
    flashcardsLogger.error('Get flashcards error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get flashcards');
  }
}

/**
 * POST: Submit review result
 */
export async function POST(request: NextRequest) {
  const flashcardsLogger = logger.child({ route: 'flashcards', method: 'POST' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate request body
    const validation = await validateBody(request, flashcardReviewBodySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { cardId, quality } = validation.data;

    // Get current card state
    const { data: card } = await supabase
      .from("flashcards")
      .select("ease_factor, interval_days, repetitions, total_reviews, correct_reviews")
      .eq("id", cardId)
      .eq("user_id", user.id)
      .single();

    if (!card) {
      return notFoundResponse('Flashcard');
    }

    // Calculate new SM-2 values
    const result = calculateSM2(
      quality as SM2Quality,
      parseFloat(card.ease_factor),
      card.interval_days,
      card.repetitions
    );

    // Update card
    const isCorrect = quality >= 3;
    const newTotalReviews = (card.total_reviews || 0) + 1;
    const newCorrectReviews = (card.correct_reviews || 0) + (isCorrect ? 1 : 0);
    const retentionScore = calculateRetention(newTotalReviews, newCorrectReviews);

    await supabase
      .from("flashcards")
      .update({
        ease_factor: result.easeFactor,
        interval_days: result.interval,
        repetitions: result.repetitions,
        next_review_at: result.nextReviewAt,
        last_reviewed_at: new Date().toISOString(),
        total_reviews: newTotalReviews,
        correct_reviews: newCorrectReviews,
        retention_score: retentionScore,
      })
      .eq("id", cardId)
      .eq("user_id", user.id);

    return NextResponse.json({
      success: true,
      newEaseFactor: result.easeFactor,
      newInterval: result.interval,
      nextReviewAt: result.nextReviewAt,
      retentionScore,
    });
  } catch (error) {
    flashcardsLogger.error('Review flashcard error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to review flashcard');
  }
}
