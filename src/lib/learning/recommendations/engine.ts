/**
 * AI Recommendation Engine
 * Generates personalized study recommendations based on user activity
 */

import { createClient } from "@/lib/supabase/server";
import OpenAI from "openai";
import type {
  AIRecommendation,
  RecommendationType,
  ReadinessEstimate,
} from "../types";
import { getPreferences } from "../planner/scheduler";

function getOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Generate AI recommendations for a user
 */
export async function generateRecommendations(
  userId: string,
  options?: {
    maxRecommendations?: number;
    includeAI?: boolean;
  }
): Promise<AIRecommendation[]> {
  const supabase = await createClient();
  const recommendations: AIRecommendation[] = [];
  const now = new Date().toISOString();
  const maxRecs = options?.maxRecommendations || 5;

  // Fetch all data in parallel to avoid N+1 queries
  const [
    preferences,
    weaknessesResult,
    lowMasteryNodesResult,
    flashcardsResult,
    quizzesResult,
  ] = await Promise.all([
    getPreferences(userId),
    supabase
      .from("user_weaknesses")
      .select("*")
      .eq("user_id", userId)
      .eq("resolved", false)
      .order("severity", { ascending: false })
      .limit(5),
    supabase
      .from("knowledge_nodes")
      .select("*")
      .eq("user_id", userId)
      .lt("mastery_level", 0.5)
      .order("importance_score", { ascending: false })
      .limit(5),
    supabase
      .from("flashcards")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .or(`next_review_at.is.null,next_review_at.lte.${now}`),
    supabase
      .from("quiz_attempts")
      .select("total_score, correct_count, answers")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(5),
  ]);

  const weaknesses = weaknessesResult.data;
  const lowMasteryNodes = lowMasteryNodesResult.data;
  const dueFlashcards = flashcardsResult.count;
  const recentQuizzes = quizzesResult.data;

  // Generate recommendations based on data

  // 1. Weakness-based recommendations
  for (const weakness of weaknesses || []) {
    if (recommendations.length >= maxRecs) break;

    const rec: AIRecommendation = {
      id: crypto.randomUUID(),
      userId,
      type: "review_weakness",
      title: `Review: ${weakness.concept}`,
      description: `You've struggled with "${weakness.concept}" ${weakness.frequency} times. Focus on strengthening this area.`,
      priority: parseFloat(weakness.severity),
      materialId: weakness.material_id,
      metadata: {
        reason: "Detected weakness from quiz/chat performance",
        relatedWeaknesses: [weakness.id],
        estimatedTime: 20,
      },
      expiresAt: addDays(now, 3),
      actedOn: false,
      createdAt: now,
    };

    recommendations.push(rec);
  }

  // 2. Flashcard review recommendation
  if (dueFlashcards && dueFlashcards > 0) {
    const rec: AIRecommendation = {
      id: crypto.randomUUID(),
      userId,
      type: "revise",
      title: `Review ${dueFlashcards} flashcards`,
      description: "You have flashcards due for review. Consistent review improves retention.",
      priority: Math.min(0.9, 0.5 + dueFlashcards * 0.02),
      metadata: {
        reason: "Spaced repetition schedule",
        estimatedTime: Math.ceil(dueFlashcards * 0.5),
      },
      expiresAt: addDays(now, 1),
      actedOn: false,
      createdAt: now,
    };

    recommendations.push(rec);
  }

  // 3. Low mastery node recommendations
  for (const node of lowMasteryNodes || []) {
    if (recommendations.length >= maxRecs) break;

    // Skip if already recommended for weakness
    if (recommendations.some((r) => r.nodeId === node.id)) continue;

    const rec: AIRecommendation = {
      id: crypto.randomUUID(),
      userId,
      type: "study_next",
      title: `Study: ${node.name}`,
      description: `Your mastery of "${node.name}" is at ${Math.round(node.mastery_level * 100)}%. Time to level up!`,
      priority: parseFloat(node.importance_score) * (1 - parseFloat(node.mastery_level)),
      materialId: node.material_id,
      nodeId: node.id,
      metadata: {
        reason: "Low mastery level on important concept",
        estimatedTime: 25,
      },
      expiresAt: addDays(now, 7),
      actedOn: false,
      createdAt: now,
    };

    recommendations.push(rec);
  }

  // 4. Quiz recommendation based on recent performance
  const avgScore =
    recentQuizzes && recentQuizzes.length > 0
      ? recentQuizzes.reduce((sum, q) => sum + (q.total_score || 0), 0) / recentQuizzes.length
      : 0;

  if (avgScore > 70 && recommendations.length < maxRecs) {
    const rec: AIRecommendation = {
      id: crypto.randomUUID(),
      userId,
      type: "take_quiz",
      title: "Challenge yourself with a quiz",
      description: "Your recent performance is strong. Test yourself to reinforce learning!",
      priority: 0.6,
      metadata: {
        reason: "Good recent performance, ready for challenge",
        estimatedTime: 15,
      },
      expiresAt: addDays(now, 2),
      actedOn: false,
      createdAt: now,
    };

    recommendations.push(rec);
  }

  // 5. AI-generated recommendation (if enabled and we have context)
  if (options?.includeAI && recommendations.length < maxRecs) {
    const aiRec = await generateAIRecommendation(userId, {
      weaknesses: weaknesses || [],
      lowMasteryNodes: (lowMasteryNodes || []).map((n) => ({
        id: n.id,
        name: n.name,
        mastery: n.mastery_level,
      })),
      avgQuizScore: avgScore,
      dueFlashcards: dueFlashcards || 0,
      examDate: preferences.examDate,
    });

    if (aiRec) {
      recommendations.push(aiRec);
    }
  }

  // Sort by priority
  recommendations.sort((a, b) => b.priority - a.priority);

  // Save recommendations to database
  await saveRecommendations(supabase, recommendations);

  return recommendations.slice(0, maxRecs);
}

/**
 * Generate a recommendation using AI
 */
async function generateAIRecommendation(
  userId: string,
  context: {
    weaknesses: Array<{ concept: string; severity: number | string }>;
    lowMasteryNodes: Array<{ id: string; name: string; mastery: number | string }>;
    avgQuizScore: number;
    dueFlashcards: number;
    examDate?: string;
  }
): Promise<AIRecommendation | null> {
  try {
    const client = getOpenAIClient();

    const prompt = `Based on this student's learning data, provide a personalized study recommendation:

Weaknesses: ${context.weaknesses.map((w) => `${w.concept} (severity: ${w.severity})`).join(", ") || "None"}
Low Mastery Topics: ${context.lowMasteryNodes.map((n) => `${n.name} (${Math.round(Number(n.mastery) * 100)}%)`).join(", ") || "None"}
Recent Quiz Average: ${Math.round(context.avgQuizScore)}%
Flashcards Due: ${context.dueFlashcards}
${context.examDate ? `Days until exam: ${Math.ceil((new Date(context.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))}` : ""}

Provide ONE specific, actionable recommendation. Return JSON:
{
  "type": "study_next" | "revise" | "take_quiz" | "review_weakness",
  "title": "Short title (max 50 chars)",
  "description": "Brief description (max 150 chars)",
  "priority": 0.0-1.0,
  "estimatedMinutes": number,
  "reason": "Why this recommendation"
}

Return ONLY valid JSON, no markdown.`;

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 300,
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0]?.message?.content || "{}");

    if (!result.type || !result.title) return null;

    return {
      id: crypto.randomUUID(),
      userId,
      type: result.type as RecommendationType,
      title: result.title,
      description: result.description,
      priority: result.priority || 0.5,
      metadata: {
        reason: result.reason,
        estimatedTime: result.estimatedMinutes,
        aiGenerated: true,
      },
      expiresAt: addDays(new Date().toISOString(), 2),
      actedOn: false,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("AI recommendation error:", error);
    return null;
  }
}

/**
 * Save recommendations to database
 */
async function saveRecommendations(
  supabase: Awaited<ReturnType<typeof createClient>>,
  recommendations: AIRecommendation[]
): Promise<void> {
  if (recommendations.length === 0) return;

  await supabase.from("ai_recommendations").insert(
    recommendations.map((r) => ({
      id: r.id,
      user_id: r.userId,
      type: r.type,
      title: r.title,
      description: r.description,
      priority: r.priority,
      material_id: r.materialId,
      node_id: r.nodeId,
      metadata: r.metadata,
      expires_at: r.expiresAt,
      acted_on: r.actedOn,
    }))
  );
}

/**
 * Get active recommendations for a user
 */
export async function getRecommendations(
  userId: string,
  limit: number = 5
): Promise<AIRecommendation[]> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data } = await supabase
    .from("ai_recommendations")
    .select("*")
    .eq("user_id", userId)
    .eq("acted_on", false)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order("priority", { ascending: false })
    .limit(limit);

  return (data || []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    type: r.type as RecommendationType,
    title: r.title,
    description: r.description,
    priority: parseFloat(r.priority),
    materialId: r.material_id,
    nodeId: r.node_id,
    metadata: r.metadata as AIRecommendation["metadata"],
    expiresAt: r.expires_at,
    actedOn: r.acted_on,
    actedAt: r.acted_at,
    createdAt: r.created_at,
  }));
}

/**
 * Mark recommendation as acted upon
 */
export async function markRecommendationActed(
  recommendationId: string,
  userId: string
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from("ai_recommendations")
    .update({
      acted_on: true,
      acted_at: new Date().toISOString(),
    })
    .eq("id", recommendationId)
    .eq("user_id", userId);
}

/**
 * Estimate exam readiness
 */
export async function estimateReadiness(userId: string): Promise<ReadinessEstimate> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  // Fetch all data in parallel to avoid N+1 queries
  const [
    preferences,
    nodesResult,
    weaknessResult,
    analyticsResult,
    flashcardsResult,
  ] = await Promise.all([
    getPreferences(userId),
    supabase
      .from("knowledge_nodes")
      .select("name, mastery_level, importance_score")
      .eq("user_id", userId),
    supabase
      .from("user_weaknesses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("resolved", false),
    supabase
      .from("learning_analytics")
      .select("study_time_minutes")
      .eq("user_id", userId),
    supabase
      .from("flashcards")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .or(`next_review_at.is.null,next_review_at.lte.${now}`),
  ]);

  const nodes = nodesResult.data;
  const weaknessCount = weaknessResult.count;
  const analytics = analyticsResult.data;

  const masteryLevels = (nodes || []).map((n) => parseFloat(n.mastery_level));
  const avgMastery =
    masteryLevels.length > 0
      ? masteryLevels.reduce((a, b) => a + b, 0) / masteryLevels.length
      : 0;

  const totalStudyTime = (analytics || []).reduce(
    (sum, a) => sum + a.study_time_minutes,
    0
  );

  // Calculate days to exam
  let daysToExam: number | undefined;
  if (preferences.examDate) {
    daysToExam = Math.ceil(
      (new Date(preferences.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
  }

  // Calculate readiness
  const weaknessPenalty = Math.min(0.3, (weaknessCount || 0) * 0.05);
  const timeFactor = daysToExam
    ? Math.min(1, totalStudyTime / (daysToExam * 60))
    : 0;

  const overall = Math.max(
    0,
    Math.min(100, Math.round((avgMastery - weaknessPenalty + timeFactor * 0.1) * 100))
  );

  // By topic readiness
  const byTopic = (nodes || [])
    .sort((a, b) => parseFloat(b.importance_score) - parseFloat(a.importance_score))
    .slice(0, 10)
    .map((n) => ({
      topic: n.name,
      readiness: Math.round(parseFloat(n.mastery_level) * 100),
    }));

  // Generate recommendations
  const recommendations: string[] = [];

  if (weaknessCount && weaknessCount > 3) {
    recommendations.push("Focus on resolving your identified weaknesses");
  }

  if (avgMastery < 0.5) {
    recommendations.push("Increase study time to improve overall mastery");
  }

  if (daysToExam && daysToExam < 7 && avgMastery < 0.7) {
    recommendations.push("Prioritize high-importance topics in your remaining time");
  }

  if (flashcardsResult.count && flashcardsResult.count > 20) {
    recommendations.push("Clear your flashcard backlog to maintain retention");
  }

  return {
    overall,
    byTopic,
    factors: {
      mastery: Math.round(avgMastery * 100),
      weaknessCount: weaknessCount || 0,
      studyTime: totalStudyTime,
      daysToExam,
    },
    recommendations,
  };
}

/**
 * Helper to add days to a date string
 */
function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

/**
 * Refresh recommendations (clear old and generate new)
 */
export async function refreshRecommendations(userId: string): Promise<AIRecommendation[]> {
  const supabase = await createClient();

  // Clear expired and acted-on recommendations
  const now = new Date().toISOString();

  await supabase
    .from("ai_recommendations")
    .delete()
    .eq("user_id", userId)
    .or(`acted_on.eq.true,expires_at.lt.${now}`);

  // Generate new recommendations
  return generateRecommendations(userId, { includeAI: true });
}
