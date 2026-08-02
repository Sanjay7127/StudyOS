/**
 * Weakness Detection
 * Analyzes user activity to identify learning weaknesses
 */

import { createClient } from "@/lib/supabase/server";
import type {
  UserWeakness,
  WeaknessReport,
  WeaknessType,
} from "../types";

/**
 * Detect weaknesses from quiz attempt
 */
export async function detectFromQuizAttempt(
  userId: string,
  quizAttemptId: string
): Promise<UserWeakness[]> {
  const supabase = await createClient();

  // Fetch quiz attempt with evaluations
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select(
      `
      *,
      quiz:quizzes(material_id)
    `
    )
    .eq("id", quizAttemptId)
    .eq("user_id", userId)
    .single();

  if (!attempt) return [];

  const weaknesses: UserWeakness[] = [];
  const now = new Date().toISOString();
  const materialId = (attempt.quiz as { material_id?: string })?.material_id;

  // Analyze incorrect answers
  const evaluations = (attempt.evaluations as Array<{
    questionId: string;
    correct: boolean;
    concept?: string;
    topic?: string;
    responseTime?: number;
  }>) || [];

  const incorrectByTopic: Record<
    string,
    { count: number; questionIds: string[]; responseTimes: number[] }
  > = {};

  for (const evaluation of evaluations) {
    if (!evaluation.correct) {
      const concept = evaluation.concept || evaluation.topic || "General";

      if (!incorrectByTopic[concept]) {
        incorrectByTopic[concept] = { count: 0, questionIds: [], responseTimes: [] };
      }

      incorrectByTopic[concept].count++;
      incorrectByTopic[concept].questionIds.push(evaluation.questionId);
      if (evaluation.responseTime) {
        incorrectByTopic[concept].responseTimes.push(evaluation.responseTime);
      }
    }
  }

  // Create weakness entries for concepts with incorrect answers
  for (const [concept, data] of Object.entries(incorrectByTopic)) {
    // Check if weakness already exists
    const { data: existing } = await supabase
      .from("user_weaknesses")
      .select("*")
      .eq("user_id", userId)
      .eq("concept", concept)
      .eq("resolved", false)
      .single();

    if (existing) {
      // Update existing weakness
      const newFrequency = existing.frequency + data.count;
      const avgResponseTime =
        data.responseTimes.length > 0
          ? data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length
          : 0;

      const newSeverity = calculateSeverity(
        newFrequency,
        newFrequency + 1, // Assume at least one correct per topic
        avgResponseTime,
        0
      );

      await supabase
        .from("user_weaknesses")
        .update({
          frequency: newFrequency,
          severity: newSeverity,
          last_occurred: now,
          metadata: {
            ...(existing.metadata as object || {}),
            quizIds: [
              ...((existing.metadata as { quizIds?: string[] })?.quizIds || []),
              quizAttemptId,
            ],
            questionIds: [
              ...((existing.metadata as { questionIds?: string[] })?.questionIds || []),
              ...data.questionIds,
            ],
          },
        })
        .eq("id", existing.id);
    } else {
      // Create new weakness
      const severity = calculateSeverity(
        data.count,
        data.count + 1,
        data.responseTimes.length > 0
          ? data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length
          : 0,
        0
      );

      const weakness: UserWeakness = {
        id: crypto.randomUUID(),
        userId,
        materialId,
        concept,
        weaknessType: "incorrect_answer",
        frequency: data.count,
        severity,
        lastOccurred: now,
        resolved: false,
        metadata: {
          quizIds: [quizAttemptId],
          questionIds: data.questionIds,
          responseTimes: data.responseTimes,
        },
        createdAt: now,
        updatedAt: now,
      };

      await supabase.from("user_weaknesses").insert({
        id: weakness.id,
        user_id: weakness.userId,
        material_id: weakness.materialId,
        concept: weakness.concept,
        weakness_type: weakness.weaknessType,
        frequency: weakness.frequency,
        severity: weakness.severity,
        last_occurred: weakness.lastOccurred,
        resolved: weakness.resolved,
        metadata: weakness.metadata,
      });

      weaknesses.push(weakness);
    }
  }

  // Also add existing weaknesses from attempt data
  const attemptWeaknesses = (attempt.weaknesses as string[]) || [];
  for (const topic of attemptWeaknesses) {
    if (!incorrectByTopic[topic]) {
      const { data: existing } = await supabase
        .from("user_weaknesses")
        .select("*")
        .eq("user_id", userId)
        .eq("concept", topic)
        .eq("resolved", false)
        .single();

      if (!existing) {
        const weakness: UserWeakness = {
          id: crypto.randomUUID(),
          userId,
          materialId,
          concept: topic,
          weaknessType: "incorrect_answer",
          frequency: 1,
          severity: 0.5,
          lastOccurred: now,
          resolved: false,
          metadata: { quizIds: [quizAttemptId] },
          createdAt: now,
          updatedAt: now,
        };

        await supabase.from("user_weaknesses").insert({
          id: weakness.id,
          user_id: weakness.userId,
          material_id: weakness.materialId,
          concept: weakness.concept,
          weakness_type: weakness.weaknessType,
          frequency: weakness.frequency,
          severity: weakness.severity,
          last_occurred: weakness.lastOccurred,
          resolved: weakness.resolved,
          metadata: weakness.metadata,
        });

        weaknesses.push(weakness);
      }
    }
  }

  return weaknesses;
}

/**
 * Detect weaknesses from low confidence chat responses
 */
export async function detectFromChatSession(
  userId: string,
  sessionId: string
): Promise<UserWeakness[]> {
  const supabase = await createClient();

  // Fetch low-confidence messages
  const { data: messages } = await supabase
    .from("rag_chat_messages")
    .select("*")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .eq("role", "assistant")
    .lt("confidence_score", 0.5);

  if (!messages || messages.length === 0) return [];

  // Get session material
  const { data: session } = await supabase
    .from("rag_chat_sessions")
    .select("material_id")
    .eq("id", sessionId)
    .single();

  const materialId = session?.material_id;
  const weaknesses: UserWeakness[] = [];
  const now = new Date().toISOString();

  // Group by cited concepts/sections
  const lowConfidenceTopics: Record<string, number> = {};

  for (const msg of messages) {
    const citations = (msg.citations as Array<{ sectionTitle?: string }>) || [];
    for (const citation of citations) {
      const topic = citation.sectionTitle || "General";
      lowConfidenceTopics[topic] = (lowConfidenceTopics[topic] || 0) + 1;
    }
  }

  // Create weaknesses for frequently low-confidence topics
  for (const [topic, count] of Object.entries(lowConfidenceTopics)) {
    if (count >= 2) {
      // Only if appears multiple times
      const { data: existing } = await supabase
        .from("user_weaknesses")
        .select("*")
        .eq("user_id", userId)
        .eq("concept", topic)
        .eq("resolved", false)
        .single();

      if (!existing) {
        const weakness: UserWeakness = {
          id: crypto.randomUUID(),
          userId,
          materialId,
          concept: topic,
          weaknessType: "low_confidence",
          frequency: count,
          severity: 0.4,
          lastOccurred: now,
          resolved: false,
          createdAt: now,
          updatedAt: now,
        };

        await supabase.from("user_weaknesses").insert({
          id: weakness.id,
          user_id: weakness.userId,
          material_id: weakness.materialId,
          concept: weakness.concept,
          weakness_type: weakness.weaknessType,
          frequency: weakness.frequency,
          severity: weakness.severity,
          last_occurred: weakness.lastOccurred,
          resolved: weakness.resolved,
        });

        weaknesses.push(weakness);
      }
    }
  }

  return weaknesses;
}

/**
 * Calculate weakness severity
 */
export function calculateSeverity(
  incorrectCount: number,
  totalAttempts: number,
  avgResponseTimeSeconds: number,
  searchFrequency: number
): number {
  const accuracy = totalAttempts > 0 ? 1 - incorrectCount / totalAttempts : 0;
  const timeScore = Math.min(1, avgResponseTimeSeconds / 60);
  const searchScore = Math.min(1, searchFrequency / 5);

  // Weighted combination
  const severity =
    (1 - accuracy) * 0.5 + timeScore * 0.25 + searchScore * 0.25;

  return Math.round(Math.min(1, Math.max(0, severity)) * 100) / 100;
}

/**
 * Get user's active weaknesses
 */
export async function getWeaknesses(
  userId: string,
  options?: {
    materialId?: string;
    resolved?: boolean;
    limit?: number;
  }
): Promise<UserWeakness[]> {
  const supabase = await createClient();

  let query = supabase
    .from("user_weaknesses")
    .select("*")
    .eq("user_id", userId)
    .order("severity", { ascending: false });

  if (options?.materialId) {
    query = query.eq("material_id", options.materialId);
  }

  if (options?.resolved !== undefined) {
    query = query.eq("resolved", options.resolved);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data } = await query;

  return (data || []).map((w) => ({
    id: w.id,
    userId: w.user_id,
    nodeId: w.node_id,
    materialId: w.material_id,
    concept: w.concept,
    weaknessType: w.weakness_type as WeaknessType,
    frequency: w.frequency,
    severity: parseFloat(w.severity),
    lastOccurred: w.last_occurred,
    resolved: w.resolved,
    resolvedAt: w.resolved_at,
    metadata: w.metadata as UserWeakness["metadata"],
    createdAt: w.created_at,
    updatedAt: w.updated_at,
  }));
}

/**
 * Generate weakness report
 */
export async function generateWeaknessReport(
  userId: string
): Promise<WeaknessReport> {
  const supabase = await createClient();

  const { data: all } = await supabase
    .from("user_weaknesses")
    .select("*")
    .eq("user_id", userId);

  const weaknesses = all || [];
  const active = weaknesses.filter((w) => !w.resolved);
  const resolved = weaknesses.filter((w) => w.resolved);

  // Group by type
  const byType: Record<WeaknessType, number> = {
    incorrect_answer: 0,
    low_confidence: 0,
    slow_response: 0,
    frequent_search: 0,
  };

  for (const w of active) {
    byType[w.weakness_type as WeaknessType]++;
  }

  // Group by severity
  const bySeverity = { high: 0, medium: 0, low: 0 };
  for (const w of active) {
    const severity = parseFloat(w.severity);
    if (severity >= 0.7) bySeverity.high++;
    else if (severity >= 0.4) bySeverity.medium++;
    else bySeverity.low++;
  }

  // Top concepts
  const topConcepts = active
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 5)
    .map((w) => ({
      concept: w.concept,
      frequency: w.frequency,
      severity: parseFloat(w.severity),
    }));

  return {
    userId,
    totalWeaknesses: weaknesses.length,
    resolvedWeaknesses: resolved.length,
    activeWeaknesses: active.map((w) => ({
      id: w.id,
      userId: w.user_id,
      nodeId: w.node_id,
      materialId: w.material_id,
      concept: w.concept,
      weaknessType: w.weakness_type as WeaknessType,
      frequency: w.frequency,
      severity: parseFloat(w.severity),
      lastOccurred: w.last_occurred,
      resolved: w.resolved,
      resolvedAt: w.resolved_at,
      metadata: w.metadata as UserWeakness["metadata"],
      createdAt: w.created_at,
      updatedAt: w.updated_at,
    })),
    byType,
    bySeverity,
    topConcepts,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Mark weakness as resolved
 */
export async function resolveWeakness(
  weaknessId: string,
  userId: string
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from("user_weaknesses")
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", weaknessId)
    .eq("user_id", userId);
}
