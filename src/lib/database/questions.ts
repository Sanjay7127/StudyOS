import { createClient } from "@/lib/supabase/client";
import type { Question, InsertTables, UpdateTables } from "@/types/database";

export async function getQuestionsByQuiz(quizId: string): Promise<Question[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("questions")
    .select("*")
    .eq("quiz_id", quizId)
    .order("order_index", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as Question[];
}

export async function getQuestion(id: string): Promise<Question | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("questions")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data as Question;
}

export async function createQuestion(
  question: InsertTables<"questions">
): Promise<Question> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("questions")
    .insert(question as Record<string, unknown>)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Question;
}

export async function createQuestions(
  questions: InsertTables<"questions">[]
): Promise<Question[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("questions")
    .insert(questions as Record<string, unknown>[])
    .select();

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as Question[];
}

export async function updateQuestion(
  id: string,
  updates: UpdateTables<"questions">
): Promise<Question> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("questions")
    .update(updates as Record<string, unknown>)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Question;
}

export async function deleteQuestion(id: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("questions")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteQuestionsByQuiz(quizId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("questions")
    .delete()
    .eq("quiz_id", quizId);

  if (error) {
    throw new Error(error.message);
  }
}
