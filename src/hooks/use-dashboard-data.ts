"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "./use-auth";
import { getProfile } from "@/lib/database/profiles";
import { getRecentQuizzes, getQuizStats } from "@/lib/database/quizzes";
import { getLearningProgress } from "@/lib/database/learning-progress";
import { getRecentAgentRuns } from "@/lib/database/agent-runs";
import type { Profile, Quiz, LearningProgress, AgentRun } from "@/types/database";

interface DashboardData {
  profile: Profile | null;
  recentQuizzes: Quiz[];
  quizStats: {
    total: number;
    completed: number;
    pending: number;
    averageScore: number;
  };
  learningProgress: LearningProgress | null;
  recentAgentRuns: AgentRun[];
}

export function useDashboardData() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData>({
    profile: null,
    recentQuizzes: [],
    quizStats: { total: 0, completed: 0, pending: 0, averageScore: 0 },
    learningProgress: null,
    recentAgentRuns: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [profile, recentQuizzes, quizStats, learningProgress, recentAgentRuns] =
        await Promise.all([
          getProfile(user.id),
          getRecentQuizzes(user.id, 5),
          getQuizStats(user.id),
          getLearningProgress(user.id),
          getRecentAgentRuns(user.id, 5),
        ]);

      setData({
        profile,
        recentQuizzes,
        quizStats,
        learningProgress,
        recentAgentRuns,
      });
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch dashboard data"));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [authLoading, fetchData]);

  return {
    ...data,
    loading: loading || authLoading,
    error,
    refetch: fetchData,
  };
}
