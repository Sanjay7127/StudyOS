/**
 * Weakness Detection API
 * GET: Get user weaknesses
 * POST: Detect weaknesses from activity
 * PATCH: Update weakness (resolve)
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  getWeaknesses,
  detectFromQuizAttempt,
  detectFromChatSession,
  generateWeaknessReport,
  resolveWeakness,
} from "@/lib/learning";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema } from "@/lib/validations/schemas/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schema
const weaknessQuerySchema = z.object({
  report: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  materialId: uuidSchema.optional(),
  resolved: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
});

// POST schema
const detectWeaknessSchema = z.object({
  quizAttemptId: uuidSchema.optional(),
  chatSessionId: uuidSchema.optional(),
});

// PATCH schema
const resolveWeaknessSchema = z.object({
  weaknessId: uuidSchema,
});

/**
 * GET: Get user weaknesses or report
 */
export async function GET(request: NextRequest) {
  const weaknessLogger = logger.child({ route: 'weaknesses', method: 'GET' });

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
    const validation = validateQuery(request, weaknessQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { report, materialId, resolved } = validation.data;

    if (report) {
      const weaknessReport = await generateWeaknessReport(user.id);
      return NextResponse.json(weaknessReport);
    }

    const weaknesses = await getWeaknesses(user.id, {
      materialId: materialId || undefined,
      resolved: resolved || false,
      limit: 50,
    });

    return NextResponse.json({ weaknesses });
  } catch (error) {
    weaknessLogger.error('Get weaknesses error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get weaknesses');
  }
}

/**
 * POST: Detect weaknesses from activity
 */
export async function POST(request: NextRequest) {
  const weaknessLogger = logger.child({ route: 'weaknesses', method: 'POST' });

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
    const validation = await validateBody(request, detectWeaknessSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { quizAttemptId, chatSessionId } = validation.data;

    let detected: Awaited<ReturnType<typeof detectFromQuizAttempt>> = [];

    if (quizAttemptId) {
      detected = await detectFromQuizAttempt(user.id, quizAttemptId);
    } else if (chatSessionId) {
      detected = await detectFromChatSession(user.id, chatSessionId);
    } else {
      return NextResponse.json(
        { error: "quizAttemptId or chatSessionId is required" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      detected: detected.length,
      weaknesses: detected,
    });
  } catch (error) {
    weaknessLogger.error('Detect weaknesses error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to detect weaknesses');
  }
}

/**
 * PATCH: Resolve a weakness
 */
export async function PATCH(request: NextRequest) {
  const weaknessLogger = logger.child({ route: 'weaknesses', method: 'PATCH' });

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
    const validation = await validateBody(request, resolveWeaknessSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { weaknessId } = validation.data;

    await resolveWeakness(weaknessId, user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    weaknessLogger.error('Resolve weakness error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to resolve weakness');
  }
}
