/**
 * Study Planner Scheduler
 * Generates personalized study schedules based on preferences and weak areas
 */

import { createClient } from "@/lib/supabase/server";
import { addDays, format, parseISO, differenceInDays } from "date-fns";
import type {
  StudyTask,
  StudyPreferences,
  DailyPlan,
  WeeklyPlan,
  TaskType,
  TaskPriority,
  KnowledgeNode,
} from "../types";

/**
 * Get or create user study preferences
 */
export async function getPreferences(userId: string): Promise<StudyPreferences> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("study_preferences")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (data) {
    return {
      id: data.id,
      userId: data.user_id,
      availableHoursPerDay: parseFloat(data.available_hours_per_day),
      preferredStudyTimes: data.preferred_study_times as string[],
      examDate: data.exam_date,
      revisionFrequency: data.revision_frequency as StudyPreferences["revisionFrequency"],
      focusAreas: data.focus_areas as string[],
      notificationEnabled: data.notification_enabled,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  // Create default preferences
  const defaultPrefs: StudyPreferences = {
    id: crypto.randomUUID(),
    userId,
    availableHoursPerDay: 2,
    preferredStudyTimes: ["morning", "evening"],
    revisionFrequency: "every_2_days",
    focusAreas: [],
    notificationEnabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await supabase.from("study_preferences").insert({
    id: defaultPrefs.id,
    user_id: userId,
    available_hours_per_day: defaultPrefs.availableHoursPerDay,
    preferred_study_times: defaultPrefs.preferredStudyTimes,
    revision_frequency: defaultPrefs.revisionFrequency,
    focus_areas: defaultPrefs.focusAreas,
    notification_enabled: defaultPrefs.notificationEnabled,
  });

  return defaultPrefs;
}

/**
 * Update user study preferences
 */
export async function updatePreferences(
  userId: string,
  updates: Partial<Omit<StudyPreferences, "id" | "userId" | "createdAt" | "updatedAt">>
): Promise<StudyPreferences> {
  const supabase = await createClient();

  const updateData: Record<string, unknown> = {};

  if (updates.availableHoursPerDay !== undefined) {
    updateData.available_hours_per_day = updates.availableHoursPerDay;
  }
  if (updates.preferredStudyTimes !== undefined) {
    updateData.preferred_study_times = updates.preferredStudyTimes;
  }
  if (updates.examDate !== undefined) {
    updateData.exam_date = updates.examDate;
  }
  if (updates.revisionFrequency !== undefined) {
    updateData.revision_frequency = updates.revisionFrequency;
  }
  if (updates.focusAreas !== undefined) {
    updateData.focus_areas = updates.focusAreas;
  }
  if (updates.notificationEnabled !== undefined) {
    updateData.notification_enabled = updates.notificationEnabled;
  }

  await supabase
    .from("study_preferences")
    .update(updateData)
    .eq("user_id", userId);

  return getPreferences(userId);
}

/**
 * Generate daily study tasks
 */
export async function generateDailyTasks(
  userId: string,
  date: string,
  options?: {
    weakNodes?: KnowledgeNode[];
    dueFlashcards?: number;
    materialIds?: string[];
  }
): Promise<StudyTask[]> {
  const supabase = await createClient();
  const preferences = await getPreferences(userId);

  const tasks: StudyTask[] = [];
  const now = new Date().toISOString();
  const availableMinutes = preferences.availableHoursPerDay * 60;
  let allocatedMinutes = 0;

  // Priority 1: Review weak areas
  const weakNodes = options?.weakNodes || [];
  for (const node of weakNodes.slice(0, 3)) {
    if (allocatedMinutes >= availableMinutes) break;

    const task: StudyTask = {
      id: crypto.randomUUID(),
      userId,
      materialId: node.materialId,
      nodeId: node.id,
      taskType: "review",
      title: `Review: ${node.name}`,
      description: `Focus on strengthening your understanding of ${node.name}`,
      scheduledDate: date,
      durationMinutes: 20,
      priority: "high",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    tasks.push(task);
    allocatedMinutes += 20;
  }

  // Priority 2: Flashcard reviews
  const dueFlashcards = options?.dueFlashcards || 0;
  if (dueFlashcards > 0 && allocatedMinutes < availableMinutes) {
    const flashcardMinutes = Math.min(
      Math.ceil(dueFlashcards * 0.5), // ~30 seconds per card
      30, // Max 30 minutes
      availableMinutes - allocatedMinutes
    );

    const task: StudyTask = {
      id: crypto.randomUUID(),
      userId,
      taskType: "flashcard",
      title: `Review ${dueFlashcards} flashcards`,
      description: "Complete your daily flashcard review",
      scheduledDate: date,
      durationMinutes: flashcardMinutes,
      priority: "high",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    tasks.push(task);
    allocatedMinutes += flashcardMinutes;
  }

  // Priority 3: Quiz practice
  if (allocatedMinutes < availableMinutes - 15) {
    const materialIds = options?.materialIds || [];

    if (materialIds.length > 0) {
      const task: StudyTask = {
        id: crypto.randomUUID(),
        userId,
        materialId: materialIds[0],
        taskType: "quiz",
        title: "Practice quiz",
        description: "Test your knowledge with a practice quiz",
        scheduledDate: date,
        durationMinutes: 15,
        priority: "medium",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      };

      tasks.push(task);
      allocatedMinutes += 15;
    }
  }

  // Priority 4: New learning (if time permits)
  if (allocatedMinutes < availableMinutes - 20) {
    const materialIds = options?.materialIds || [];

    for (const materialId of materialIds) {
      if (allocatedMinutes >= availableMinutes) break;

      // Check if there are nodes with low mastery to learn
      const { data: lowMasteryNodes } = await supabase
        .from("knowledge_nodes")
        .select("*")
        .eq("user_id", userId)
        .eq("material_id", materialId)
        .lt("mastery_level", 0.3)
        .order("importance_score", { ascending: false })
        .limit(1);

      if (lowMasteryNodes && lowMasteryNodes.length > 0) {
        const node = lowMasteryNodes[0];
        const task: StudyTask = {
          id: crypto.randomUUID(),
          userId,
          materialId,
          nodeId: node.id,
          taskType: "learn",
          title: `Learn: ${node.name}`,
          description: `Study and understand ${node.name}`,
          scheduledDate: date,
          durationMinutes: 25,
          priority: "medium",
          status: "pending",
          createdAt: now,
          updatedAt: now,
        };

        tasks.push(task);
        allocatedMinutes += 25;
      }
    }
  }

  // Save tasks to database
  if (tasks.length > 0) {
    await supabase.from("study_tasks").insert(
      tasks.map((t) => ({
        id: t.id,
        user_id: t.userId,
        material_id: t.materialId,
        node_id: t.nodeId,
        task_type: t.taskType,
        title: t.title,
        description: t.description,
        scheduled_date: t.scheduledDate,
        scheduled_time: t.scheduledTime,
        duration_minutes: t.durationMinutes,
        priority: t.priority,
        status: t.status,
      }))
    );
  }

  return tasks;
}

/**
 * Get tasks for a specific date
 */
export async function getTasksForDate(
  userId: string,
  date: string
): Promise<DailyPlan> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("study_tasks")
    .select("*")
    .eq("user_id", userId)
    .eq("scheduled_date", date)
    .order("priority", { ascending: true })
    .order("scheduled_time", { ascending: true, nullsFirst: false });

  const tasks: StudyTask[] = (data || []).map((t) => ({
    id: t.id,
    userId: t.user_id,
    materialId: t.material_id,
    nodeId: t.node_id,
    taskType: t.task_type as TaskType,
    title: t.title,
    description: t.description,
    scheduledDate: t.scheduled_date,
    scheduledTime: t.scheduled_time,
    durationMinutes: t.duration_minutes,
    priority: t.priority as TaskPriority,
    status: t.status as StudyTask["status"],
    completedAt: t.completed_at,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  }));

  const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
  const completedMinutes = tasks
    .filter((t) => t.status === "completed")
    .reduce((sum, t) => sum + t.durationMinutes, 0);

  return {
    date,
    tasks,
    totalMinutes,
    completedMinutes,
    progress: totalMinutes > 0 ? Math.round((completedMinutes / totalMinutes) * 100) : 0,
  };
}

/**
 * Get weekly plan
 */
export async function getWeeklyPlan(
  userId: string,
  startDate: string
): Promise<WeeklyPlan> {
  const start = parseISO(startDate);
  const days: DailyPlan[] = [];

  for (let i = 0; i < 7; i++) {
    const date = format(addDays(start, i), "yyyy-MM-dd");
    const dayPlan = await getTasksForDate(userId, date);
    days.push(dayPlan);
  }

  const totalTasks = days.reduce((sum, d) => sum + d.tasks.length, 0);
  const completedTasks = days.reduce(
    (sum, d) => sum + d.tasks.filter((t) => t.status === "completed").length,
    0
  );

  return {
    startDate,
    endDate: format(addDays(start, 6), "yyyy-MM-dd"),
    days,
    totalTasks,
    completedTasks,
  };
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  userId: string,
  status: StudyTask["status"]
): Promise<void> {
  const supabase = await createClient();

  const updates: Record<string, unknown> = { status };

  if (status === "completed") {
    updates.completed_at = new Date().toISOString();
  }

  await supabase
    .from("study_tasks")
    .update(updates)
    .eq("id", taskId)
    .eq("user_id", userId);
}

/**
 * Calculate days until exam
 */
export async function getDaysUntilExam(userId: string): Promise<number | null> {
  const preferences = await getPreferences(userId);

  if (!preferences.examDate) return null;

  const examDate = parseISO(preferences.examDate);
  const today = new Date();

  return differenceInDays(examDate, today);
}

/**
 * Delete old completed tasks (cleanup)
 */
export async function cleanupOldTasks(
  userId: string,
  daysToKeep: number = 30
): Promise<number> {
  const supabase = await createClient();

  const cutoffDate = format(addDays(new Date(), -daysToKeep), "yyyy-MM-dd");

  const { data } = await supabase
    .from("study_tasks")
    .delete()
    .eq("user_id", userId)
    .eq("status", "completed")
    .lt("scheduled_date", cutoffDate)
    .select("id");

  return data?.length || 0;
}
