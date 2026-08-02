/**
 * Study Planner API
 * GET: Get study plan/tasks/preferences
 * POST: Generate study tasks
 * PATCH: Update task status or preferences
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  getPreferences,
  updatePreferences,
  generateDailyTasks,
  getTasksForDate,
  getWeeklyPlan,
  updateTaskStatus,
  getDaysUntilExam,
} from "@/lib/learning";
import type { KnowledgeNode } from "@/lib/learning/types";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema, dateStringSchema } from "@/lib/validations/schemas/common";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schema
const plannerQuerySchema = z.object({
  type: z.enum(['tasks', 'preferences', 'weekly']).default('tasks'),
  date: dateStringSchema.optional(),
});

// Generate tasks schema
const generateTasksSchema = z.object({
  date: dateStringSchema,
  materialIds: z.array(uuidSchema).optional(),
});

// Patch schema
const patchPlannerSchema = z.object({
  taskId: uuidSchema.optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped']).optional(),
  preferences: z.object({
    availableHoursPerDay: z.number().min(0.5).max(12).optional(),
    preferredStudyTimes: z.array(z.enum(['morning', 'afternoon', 'evening'])).optional(),
    examDate: dateStringSchema.optional().nullable().transform(v => v ?? undefined),
    revisionFrequency: z.enum(['daily', 'every_2_days', 'weekly']).optional(),
  }).optional(),
});

/**
 * GET: Get study plan, tasks, or preferences
 */
export async function GET(request: NextRequest) {
  const plannerLogger = logger.child({ route: 'planner', method: 'GET' });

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
    const validation = validateQuery(request, plannerQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { type, date: queryDate } = validation.data;
    const date = queryDate || new Date().toISOString().split("T")[0];

    if (type === "preferences") {
      const preferences = await getPreferences(user.id);
      const daysUntilExam = await getDaysUntilExam(user.id);

      return NextResponse.json({
        preferences,
        daysUntilExam,
      });
    }

    if (type === "weekly") {
      const weeklyPlan = await getWeeklyPlan(user.id, date);
      return NextResponse.json(weeklyPlan);
    }

    // Default: daily tasks
    const dailyPlan = await getTasksForDate(user.id, date);
    return NextResponse.json(dailyPlan);
  } catch (error) {
    plannerLogger.error('Get planner error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get planner');
  }
}

/**
 * POST: Generate study tasks
 */
export async function POST(request: NextRequest) {
  const plannerLogger = logger.child({ route: 'planner', method: 'POST' });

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
    const validation = await validateBody(request, generateTasksSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { date, materialIds } = validation.data;

    // Get weak nodes for the user
    const { data: weakNodes } = await supabase
      .from("knowledge_nodes")
      .select("*")
      .eq("user_id", user.id)
      .lt("mastery_level", 0.5)
      .order("importance_score", { ascending: false })
      .limit(5);

    // Get due flashcards count
    const { count: dueFlashcards } = await supabase
      .from("flashcards")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .or(`next_review_at.is.null,next_review_at.lte.${new Date().toISOString()}`);

    const tasks = await generateDailyTasks(user.id, date, {
      weakNodes: (weakNodes || []).map((n) => ({
        id: n.id,
        materialId: n.material_id,
        userId: n.user_id,
        type: n.type,
        name: n.name,
        description: n.description,
        importanceScore: parseFloat(n.importance_score),
        masteryLevel: parseFloat(n.mastery_level),
        createdAt: n.created_at,
        updatedAt: n.updated_at,
      })) as KnowledgeNode[],
      dueFlashcards: dueFlashcards || 0,
      materialIds,
    });

    plannerLogger.info('Tasks generated', { date, tasksGenerated: tasks.length });

    return NextResponse.json({
      success: true,
      tasksGenerated: tasks.length,
      tasks,
    });
  } catch (error) {
    plannerLogger.error('Generate tasks error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to generate tasks');
  }
}

/**
 * PATCH: Update task status or preferences
 */
export async function PATCH(request: NextRequest) {
  const plannerLogger = logger.child({ route: 'planner', method: 'PATCH' });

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
    const validation = await validateBody(request, patchPlannerSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { taskId, status, preferences } = validation.data;

    // Update task status
    if (taskId && status) {
      await updateTaskStatus(taskId, user.id, status);
      return NextResponse.json({ success: true, taskId, status });
    }

    // Update preferences
    if (preferences) {
      const updated = await updatePreferences(user.id, preferences);
      return NextResponse.json({ success: true, preferences: updated });
    }

    return NextResponse.json(
      { error: "taskId/status or preferences required" },
      { status: 400 }
    );
  } catch (error) {
    plannerLogger.error('Update planner error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to update');
  }
}
