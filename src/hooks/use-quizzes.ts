"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "./use-auth";
import {
  getQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
} from "@/lib/database/quizzes";
import type { Quiz, InsertTables, UpdateTables } from "@/types/database";

interface UseQuizzesOptions {
  limit?: number;
  status?: "pending" | "in_progress" | "completed";
}

export function useQuizzes(options?: UseQuizzesOptions) {
  const { user, loading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuizzes = useCallback(async () => {
    if (!user) {
      setQuizzes([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getQuizzes(user.id, options);
      setQuizzes(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch quizzes"));
    } finally {
      setLoading(false);
    }
  }, [user, options]);

  useEffect(() => {
    if (!authLoading) {
      fetchQuizzes();
    }
  }, [authLoading, fetchQuizzes]);

  const create = useCallback(
    async (quiz: Omit<InsertTables<"quizzes">, "user_id">) => {
      if (!user) throw new Error("Not authenticated");

      const newQuiz = await createQuiz({ ...quiz, user_id: user.id });
      setQuizzes((prev) => [newQuiz, ...prev]);
      return newQuiz;
    },
    [user]
  );

  const update = useCallback(
    async (id: string, updates: UpdateTables<"quizzes">) => {
      const updated = await updateQuiz(id, updates);
      setQuizzes((prev) =>
        prev.map((q) => (q.id === id ? updated : q))
      );
      return updated;
    },
    []
  );

  const remove = useCallback(async (id: string) => {
    await deleteQuiz(id);
    setQuizzes((prev) => prev.filter((q) => q.id !== id));
  }, []);

  return {
    quizzes,
    loading: loading || authLoading,
    error,
    refetch: fetchQuizzes,
    create,
    update,
    remove,
  };
}

export function useQuiz(id: string) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuiz = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getQuiz(id);
      setQuiz(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch quiz"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  const update = useCallback(
    async (updates: UpdateTables<"quizzes">) => {
      const updated = await updateQuiz(id, updates);
      setQuiz(updated);
      return updated;
    },
    [id]
  );

  return {
    quiz,
    loading,
    error,
    refetch: fetchQuiz,
    update,
  };
}
