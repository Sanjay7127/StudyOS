import { createClient } from "@/lib/supabase/client";
import type { Quiz, InsertTables, UpdateTables } from "@/types/database";

export async function getQuizzes(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    status?: "pending" | "in_progress" | "completed";
    orderBy?: "created_at" | "title" | "score";
    order?: "asc" | "desc";
  }
): Promise<Quiz[]> {
  const supabase = createClient();
  const {
    limit = 10,
    offset = 0,
    status,
    orderBy = "created_at",
    order = "desc"
  } = options || {};

  let query = supabase
    .from("quizzes")
    .select("*")
    .eq("user_id", userId);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query
    .order(orderBy, { ascending: order === "asc" })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as Quiz[];
}

export async function getQuiz(id: string): Promise<Quiz | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data as Quiz;
}

export async function getQuizWithQuestions(id: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .select(`
      *,
      questions (*)
    `)
    .eq("id", id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function createQuiz(quiz: InsertTables<"quizzes">): Promise<Quiz> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .insert(quiz as Record<string, unknown>)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Quiz;
}

export async function updateQuiz(
  id: string,
  updates: UpdateTables<"quizzes">
): Promise<Quiz> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .update(updates as Record<string, unknown>)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Quiz;
}

export async function deleteQuiz(id: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("quizzes")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function getQuizStats(userId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .select("status, score")
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data || []) as Array<{ status: string; score: number | null }>;

  const total = rows.length;
  const completed = rows.filter((q) => q.status === "completed").length;
  const pending = rows.filter((q) => q.status === "pending").length;
  const scores = rows
    .filter((q) => q.score !== null)
    .map((q) => Number(q.score));
  const averageScore = scores.length > 0
    ? scores.reduce((a, b) => a + b, 0) / scores.length
    : 0;

  return {
    total,
    completed,
    pending,
    averageScore: Math.round(averageScore * 10) / 10,
  };
}

export async function getRecentQuizzes(userId: string, limit = 5): Promise<Quiz[]> {
  return getQuizzes(userId, { limit, orderBy: "created_at", order: "desc" });
}
