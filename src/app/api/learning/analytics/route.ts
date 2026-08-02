/**
 * Learning Analytics API
 * GET: Get analytics summary, streak, or sessions
 * POST: Track study session or event
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getAnalyticsSummary,
  getStreak,
  getRecentSessions,
  startSession,
  endSession,
  trackEvent,
} from "@/lib/learning";
import type { StudyActivityType } from "@/lib/learning/types";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { analyticsQuerySchema, trackSessionSchema } from "@/lib/validations/schemas/learning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET: Get analytics
 */
export async function GET(request: NextRequest) {
  const analyticsLogger = logger.child({ route: 'analytics', method: 'GET' });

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
    const validation = validateQuery(request, analyticsQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { type, days, limit, endDate: queryEndDate } = validation.data;

    if (type === "streak") {
      const streak = await getStreak(user.id);
      return NextResponse.json(streak);
    }

    if (type === "sessions") {
      const sessions = await getRecentSessions(user.id, limit);
      return NextResponse.json({ sessions });
    }

    // Default: summary
    const endDate = queryEndDate || new Date().toISOString().split("T")[0];
    const startDateObj = new Date(endDate);
    startDateObj.setDate(startDateObj.getDate() - days + 1);
    const startDate = startDateObj.toISOString().split("T")[0];

    const summary = await getAnalyticsSummary(user.id, startDate, endDate);

    // Also get learning progress for XP/level
    const { data: progress } = await supabase
      .from("learning_progress")
      .select("xp, level, streak, completed_quizzes, average_score")
      .eq("user_id", user.id)
      .single();

    return NextResponse.json({
      ...summary,
      progress: progress || {
        xp: 0,
        level: 1,
        streak: 0,
        completedQuizzes: 0,
        averageScore: 0,
      },
    });
  } catch (error) {
    analyticsLogger.error('Get analytics error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get analytics');
  }
}

/**
 * POST: Track study activity
 */
export async function POST(request: NextRequest) {
  const analyticsLogger = logger.child({ route: 'analytics', method: 'POST' });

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
    const validation = await validateBody(request, trackSessionSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { action, sessionId, activityType, materialId, durationSeconds, metadata } = validation.data;

    // Start a new session
    if (action === "start") {
      if (!activityType) {
        return NextResponse.json(
          { error: "activityType is required for start action" },
          { status: 400 }
        );
      }

      const newSessionId = await startSession(
        user.id,
        activityType as StudyActivityType,
        materialId
      );

      return NextResponse.json({
        success: true,
        sessionId: newSessionId,
      });
    }

    // End a session
    if (action === "end") {
      if (!sessionId) {
        return NextResponse.json(
          { error: "sessionId is required for end action" },
          { status: 400 }
        );
      }

      await endSession(sessionId, user.id, metadata);

      return NextResponse.json({ success: true });
    }

    // Quick track (single event)
    if (action === "track") {
      if (!activityType || !durationSeconds) {
        return NextResponse.json(
          { error: "activityType and durationSeconds are required for track action" },
          { status: 400 }
        );
      }

      await trackEvent(
        user.id,
        activityType as StudyActivityType,
        durationSeconds,
        metadata
      );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "action must be start, end, or track" },
      { status: 400 }
    );
  } catch (error) {
    analyticsLogger.error('Track analytics error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to track');
  }
}
