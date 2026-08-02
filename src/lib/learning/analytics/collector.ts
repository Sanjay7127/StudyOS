/**
 * Learning Analytics Collector
 * Tracks and aggregates learning activity data
 */

import { createClient } from "@/lib/supabase/server";
import type {
  DailyAnalytics,
  AnalyticsSummary,
  StreakInfo,
  StudySession,
  StudyActivityType,
} from "../types";

/**
 * Start a study session
 */
export async function startSession(
  userId: string,
  activityType: StudyActivityType,
  materialId?: string
): Promise<string> {
  const supabase = await createClient();

  const sessionId = crypto.randomUUID();

  await supabase.from("study_sessions").insert({
    id: sessionId,
    user_id: userId,
    material_id: materialId,
    activity_type: activityType,
    started_at: new Date().toISOString(),
  });

  return sessionId;
}

/**
 * End a study session
 */
export async function endSession(
  sessionId: string,
  userId: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const supabase = await createClient();

  const now = new Date();

  // Get session start time
  const { data: session } = await supabase
    .from("study_sessions")
    .select("started_at")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .single();

  if (!session) return;

  const startedAt = new Date(session.started_at);
  const durationSeconds = Math.round((now.getTime() - startedAt.getTime()) / 1000);

  await supabase
    .from("study_sessions")
    .update({
      ended_at: now.toISOString(),
      duration_seconds: durationSeconds,
      metadata: metadata || {},
    })
    .eq("id", sessionId)
    .eq("user_id", userId);

  // Trigger daily analytics aggregation
  await aggregateDailyAnalytics(userId, now.toISOString().split("T")[0]);
}

/**
 * Track a learning event (quick tracking without full session)
 */
export async function trackEvent(
  userId: string,
  activityType: StudyActivityType,
  durationSeconds: number,
  metadata?: Record<string, unknown>
): Promise<void> {
  const supabase = await createClient();

  const now = new Date();
  const startedAt = new Date(now.getTime() - durationSeconds * 1000);

  await supabase.from("study_sessions").insert({
    id: crypto.randomUUID(),
    user_id: userId,
    activity_type: activityType,
    started_at: startedAt.toISOString(),
    ended_at: now.toISOString(),
    duration_seconds: durationSeconds,
    metadata: metadata || {},
  });

  // Trigger daily analytics aggregation
  await aggregateDailyAnalytics(userId, now.toISOString().split("T")[0]);
}

/**
 * Aggregate daily analytics
 */
export async function aggregateDailyAnalytics(
  userId: string,
  date: string
): Promise<DailyAnalytics> {
  const supabase = await createClient();

  // Calculate study time from sessions
  const { data: sessions } = await supabase
    .from("study_sessions")
    .select("duration_seconds, activity_type, metadata")
    .eq("user_id", userId)
    .gte("started_at", `${date}T00:00:00`)
    .lt("started_at", `${date}T23:59:59`);

  let studyTimeMinutes = 0;
  let questionsAnswered = 0;
  let correctAnswers = 0;
  let flashcardsReviewed = 0;
  let flashcardsCorrect = 0;
  let chatMessages = 0;

  for (const session of sessions || []) {
    studyTimeMinutes += Math.round((session.duration_seconds || 0) / 60);

    const meta = session.metadata as Record<string, number> | null;
    if (meta) {
      questionsAnswered += meta.questionsAnswered || 0;
      correctAnswers += meta.correctCount || 0;
      flashcardsReviewed += meta.cardsReviewed || 0;
      flashcardsCorrect += meta.correctCards || 0;
      chatMessages += meta.messagesSent || 0;
    }
  }

  // Get quiz stats for the day
  const { data: quizAttempts } = await supabase
    .from("quiz_attempts")
    .select("correct_count, answers")
    .eq("user_id", userId)
    .gte("started_at", `${date}T00:00:00`)
    .lt("started_at", `${date}T23:59:59`);

  for (const attempt of quizAttempts || []) {
    const answers = attempt.answers as unknown[];
    questionsAnswered += answers?.length || 0;
    correctAnswers += attempt.correct_count || 0;
  }

  // Get flashcard reviews for the day
  const { data: flashcardReviews } = await supabase
    .from("flashcards")
    .select("id, ease_factor")
    .eq("user_id", userId)
    .gte("last_reviewed_at", `${date}T00:00:00`)
    .lt("last_reviewed_at", `${date}T23:59:59`);

  flashcardsReviewed += flashcardReviews?.length || 0;
  flashcardsCorrect += flashcardReviews?.filter((f) => f.ease_factor >= 2.5).length || 0;

  // Get chat messages for the day
  const { data: chats } = await supabase
    .from("rag_chat_messages")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "user")
    .gte("created_at", `${date}T00:00:00`)
    .lt("created_at", `${date}T23:59:59`);

  chatMessages += chats?.length || 0;

  // Upsert analytics record
  const analytics: DailyAnalytics = {
    id: crypto.randomUUID(),
    userId,
    date,
    studyTimeMinutes,
    questionsAnswered,
    correctAnswers,
    flashcardsReviewed,
    flashcardsCorrect,
    chatMessages,
    topicsStudied: [],
    masteryChanges: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await supabase.from("learning_analytics").upsert(
    {
      user_id: userId,
      date,
      study_time_minutes: studyTimeMinutes,
      questions_answered: questionsAnswered,
      correct_answers: correctAnswers,
      flashcards_reviewed: flashcardsReviewed,
      flashcards_correct: flashcardsCorrect,
      chat_messages: chatMessages,
      topics_studied: analytics.topicsStudied,
      mastery_changes: analytics.masteryChanges,
    },
    { onConflict: "user_id,date" }
  );

  // Update learning progress (XP, streak, etc.)
  await updateLearningProgress(userId, {
    studyTimeMinutes,
    questionsAnswered,
    correctAnswers,
  });

  return analytics;
}

/**
 * Update learning progress with XP and streak
 */
async function updateLearningProgress(
  userId: string,
  activity: {
    studyTimeMinutes: number;
    questionsAnswered: number;
    correctAnswers: number;
  }
): Promise<void> {
  const supabase = await createClient();

  // Calculate XP earned
  const xpEarned =
    Math.round(activity.studyTimeMinutes * 2) + // 2 XP per minute
    activity.questionsAnswered * 5 + // 5 XP per question
    activity.correctAnswers * 10; // 10 bonus XP per correct answer

  // Get current progress
  const { data: progress } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", userId)
    .single();

  const today = new Date().toISOString().split("T")[0];

  if (progress) {
    const lastActivity = progress.last_activity_date;
    let newStreak = progress.streak || 0;

    // Check streak
    if (lastActivity) {
      const lastDate = new Date(lastActivity);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      if (lastActivity === today) {
        // Same day, maintain streak
      } else if (lastDate.toISOString().split("T")[0] === yesterday.toISOString().split("T")[0]) {
        // Consecutive day, increment streak
        newStreak++;
      } else {
        // Gap, reset streak
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }

    // Calculate level (every 1000 XP)
    const newXP = (progress.xp || 0) + xpEarned;
    const newLevel = Math.floor(newXP / 1000) + 1;

    await supabase
      .from("learning_progress")
      .update({
        xp: newXP,
        level: newLevel,
        streak: newStreak,
        last_activity_date: today,
        total_questions_answered:
          (progress.total_questions_answered || 0) + activity.questionsAnswered,
        correct_answers: (progress.correct_answers || 0) + activity.correctAnswers,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);
  } else {
    // Create new progress record
    await supabase.from("learning_progress").insert({
      user_id: userId,
      xp: xpEarned,
      level: 1,
      streak: 1,
      last_activity_date: today,
      completed_quizzes: 0,
      total_questions_answered: activity.questionsAnswered,
      correct_answers: activity.correctAnswers,
      average_score: activity.questionsAnswered > 0
        ? (activity.correctAnswers / activity.questionsAnswered) * 100
        : 0,
    });
  }
}

/**
 * Get analytics summary for a date range
 */
export async function getAnalyticsSummary(
  userId: string,
  startDate: string,
  endDate: string
): Promise<AnalyticsSummary> {
  const supabase = await createClient();

  const { data: analytics } = await supabase
    .from("learning_analytics")
    .select("*")
    .eq("user_id", userId)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: true });

  const records = analytics || [];
  const days = records.length;

  let totalStudyTime = 0;
  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalFlashcards = 0;
  let totalFlashcardsCorrect = 0;
  const topicCounts: Record<string, number> = {};

  for (const record of records) {
    totalStudyTime += record.study_time_minutes;
    totalQuestions += record.questions_answered;
    totalCorrect += record.correct_answers;
    totalFlashcards += record.flashcards_reviewed;
    totalFlashcardsCorrect += record.flashcards_correct;

    for (const topic of (record.topics_studied as string[]) || []) {
      topicCounts[topic] = (topicCounts[topic] || 0) + 1;
    }
  }

  // Get streak
  const streakInfo = await getStreak(userId);

  const mostStudiedTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([topic, count]) => ({ topic, count }));

  return {
    userId,
    period: {
      start: startDate,
      end: endDate,
      days,
    },
    streak: streakInfo.current,
    totalStudyTime,
    averageStudyTime: days > 0 ? Math.round(totalStudyTime / days) : 0,
    totalQuestions,
    accuracy: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    flashcardsReviewed: totalFlashcards,
    flashcardRetention:
      totalFlashcards > 0
        ? Math.round((totalFlashcardsCorrect / totalFlashcards) * 100)
        : 0,
    topicsCount: Object.keys(topicCounts).length,
    masteryProgress: 0, // Would need node mastery changes
    mostStudiedTopics,
    dailyBreakdown: records.map((r) => ({
      id: r.id,
      userId: r.user_id,
      date: r.date,
      studyTimeMinutes: r.study_time_minutes,
      questionsAnswered: r.questions_answered,
      correctAnswers: r.correct_answers,
      flashcardsReviewed: r.flashcards_reviewed,
      flashcardsCorrect: r.flashcards_correct,
      chatMessages: r.chat_messages,
      topicsStudied: r.topics_studied as string[],
      masteryChanges: r.mastery_changes as Record<string, number>,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
  };
}

/**
 * Get current streak information
 */
export async function getStreak(userId: string): Promise<StreakInfo> {
  const supabase = await createClient();

  // Get learning progress for streak data
  const { data: progress } = await supabase
    .from("learning_progress")
    .select("streak, last_activity_date")
    .eq("user_id", userId)
    .single();

  const today = new Date().toISOString().split("T")[0];
  const lastActivity = progress?.last_activity_date;
  let current = progress?.streak || 0;

  // Check if streak is still active
  if (lastActivity) {
    const lastDate = new Date(lastActivity);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    // If last activity was more than 1 day ago, streak is broken
    if (
      lastActivity !== today &&
      lastDate.toISOString().split("T")[0] !== yesterday.toISOString().split("T")[0]
    ) {
      current = 0;
    }
  }

  // Get longest streak from analytics history
  const { data: analytics } = await supabase
    .from("learning_analytics")
    .select("date, study_time_minutes")
    .eq("user_id", userId)
    .gt("study_time_minutes", 0)
    .order("date", { ascending: true });

  let longest = 0;
  let currentStreak = 0;
  let prevDate: Date | null = null;

  for (const record of analytics || []) {
    const recordDate = new Date(record.date);

    if (prevDate) {
      const dayDiff = Math.round(
        (recordDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (dayDiff === 1) {
        currentStreak++;
      } else {
        longest = Math.max(longest, currentStreak);
        currentStreak = 1;
      }
    } else {
      currentStreak = 1;
    }

    prevDate = recordDate;
  }
  longest = Math.max(longest, currentStreak);

  return {
    current,
    longest,
    lastActivityDate: lastActivity,
    isActiveToday: lastActivity === today,
  };
}

/**
 * Get recent study sessions
 */
export async function getRecentSessions(
  userId: string,
  limit: number = 10
): Promise<StudySession[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);

  return (data || []).map((s) => ({
    id: s.id,
    userId: s.user_id,
    materialId: s.material_id,
    activityType: s.activity_type as StudyActivityType,
    startedAt: s.started_at,
    endedAt: s.ended_at,
    durationSeconds: s.duration_seconds,
    metadata: s.metadata as StudySession["metadata"],
    createdAt: s.created_at,
  }));
}
