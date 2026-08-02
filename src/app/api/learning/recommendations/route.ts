/**
 * AI Recommendations API
 * GET: Get current recommendations
 * POST: Refresh recommendations
 * PATCH: Mark as acted
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  getRecommendations,
  generateRecommendations,
  refreshRecommendations,
  markRecommendationActed,
  estimateReadiness,
} from "@/lib/learning";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema, contentLimitSchema } from "@/lib/validations/schemas/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schema
const recommendationsQuerySchema = z.object({
  type: z.enum(['recommendations', 'readiness']).default('recommendations'),
  limit: contentLimitSchema,
});

// POST schema
const refreshRecommendationsSchema = z.object({
  includeAI: z.boolean().optional().default(true),
});

// PATCH schema
const markRecommendationSchema = z.object({
  recommendationId: uuidSchema,
});

/**
 * GET: Get recommendations or readiness estimate
 */
export async function GET(request: NextRequest) {
  const recsLogger = logger.child({ route: 'recommendations', method: 'GET' });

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
    const validation = validateQuery(request, recommendationsQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { type, limit } = validation.data;

    if (type === "readiness") {
      const readiness = await estimateReadiness(user.id);
      return NextResponse.json(readiness);
    }

    // Get recommendations
    let recommendations = await getRecommendations(user.id, limit);

    // If no recommendations, generate some
    if (recommendations.length === 0) {
      recommendations = await generateRecommendations(user.id, {
        maxRecommendations: limit,
        includeAI: false,
      });
    }

    return NextResponse.json({ recommendations });
  } catch (error) {
    recsLogger.error('Get recommendations error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get recommendations');
  }
}

/**
 * POST: Refresh recommendations
 */
export async function POST(request: NextRequest) {
  const recsLogger = logger.child({ route: 'recommendations', method: 'POST' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate request body (optional)
    const validation = await validateBody(request, refreshRecommendationsSchema).catch(() => ({
      success: true as const,
      data: { includeAI: true },
    }));

    if (!validation.success) {
      return validation.error;
    }

    const recommendations = await refreshRecommendations(user.id);

    return NextResponse.json({
      success: true,
      count: recommendations.length,
      recommendations,
    });
  } catch (error) {
    recsLogger.error('Refresh recommendations error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to refresh');
  }
}

/**
 * PATCH: Mark recommendation as acted
 */
export async function PATCH(request: NextRequest) {
  const recsLogger = logger.child({ route: 'recommendations', method: 'PATCH' });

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
    const validation = await validateBody(request, markRecommendationSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { recommendationId } = validation.data;

    await markRecommendationActed(recommendationId, user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    recsLogger.error('Mark recommendation error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to mark');
  }
}
