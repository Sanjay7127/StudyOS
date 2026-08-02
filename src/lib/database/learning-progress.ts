import { createClient } from "@/lib/supabase/client";
import type { LearningProgress, UpdateTables } from "@/types/database";

export async function getLearningProgress(
  userId: string
): Promise<LearningProgress | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data as LearningProgress;
}

export async function updateLearningProgress(
  userId: string,
  updates: UpdateTables<"learning_progress">
): Promise<LearningProgress> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("learning_progress")
    .update(updates as Record<string, unknown>)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as LearningProgress;
}

export async function addXP(userId: string, xpAmount: number): Promise<LearningProgress> {
  const current = await getLearningProgress(userId);
  if (!current) {
    throw new Error("Learning progress not found");
  }

  const newXP = current.xp + xpAmount;
  const newLevel = calculateLevel(newXP);

  return updateLearningProgress(userId, {
    xp: newXP,
    level: newLevel,
    last_activity_date: new Date().toISOString().split("T")[0],
  });
}

export async function updateStreak(userId: string): Promise<LearningProgress> {
  const current = await getLearningProgress(userId);
  if (!current) {
    throw new Error("Learning progress not found");
  }

  const today = new Date().toISOString().split("T")[0];
  const lastActivity = current.last_activity_date;

  let newStreak = current.streak;

  if (lastActivity) {
    const lastDate = new Date(lastActivity);
    const todayDate = new Date(today);
    const diffDays = Math.floor(
      (todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      newStreak += 1;
    } else if (diffDays > 1) {
      newStreak = 1;
    }
  } else {
    newStreak = 1;
  }

  return updateLearningProgress(userId, {
    streak: newStreak,
    last_activity_date: today,
  });
}

export async function recordQuizCompletion(
  userId: string,
  score: number,
  totalQuestions: number
): Promise<LearningProgress> {
  const current = await getLearningProgress(userId);
  if (!current) {
    throw new Error("Learning progress not found");
  }

  const correctAnswers = Math.round((score / 100) * totalQuestions);
  const newTotalQuestions = current.total_questions_answered + totalQuestions;
  const newCorrectAnswers = current.correct_answers + correctAnswers;
  const newCompletedQuizzes = current.completed_quizzes + 1;
  const newAverageScore =
    ((Number(current.average_score) * current.completed_quizzes) + score) /
    newCompletedQuizzes;

  const xpEarned = 50 + Math.floor(score / 2);

  return updateLearningProgress(userId, {
    completed_quizzes: newCompletedQuizzes,
    total_questions_answered: newTotalQuestions,
    correct_answers: newCorrectAnswers,
    average_score: Math.round(newAverageScore * 100) / 100,
    xp: current.xp + xpEarned,
    level: calculateLevel(current.xp + xpEarned),
    last_activity_date: new Date().toISOString().split("T")[0],
  });
}

function calculateLevel(xp: number): number {
  let level = 1;
  let xpNeeded = 100;
  let totalXP = 0;

  while (totalXP + xpNeeded <= xp) {
    totalXP += xpNeeded;
    level++;
    xpNeeded += 50;
  }

  return level;
}

export function getXPForNextLevel(currentLevel: number): number {
  let totalXP = 0;
  let xpNeeded = 100;

  for (let i = 1; i <= currentLevel; i++) {
    totalXP += xpNeeded;
    xpNeeded += 50;
  }

  return totalXP;
}

export function getXPProgressInLevel(xp: number, level: number): {
  current: number;
  needed: number;
  percentage: number;
} {
  const prevLevelXP = level > 1 ? getXPForNextLevel(level - 1) : 0;
  const currentLevelXP = getXPForNextLevel(level);
  const xpInLevel = xp - prevLevelXP;
  const xpNeeded = currentLevelXP - prevLevelXP;

  return {
    current: xpInLevel,
    needed: xpNeeded,
    percentage: Math.min(100, Math.round((xpInLevel / xpNeeded) * 100)),
  };
}
