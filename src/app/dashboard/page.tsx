"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { ProgressCard } from "@/components/dashboard/progress-card";
import { RecentQuizzes } from "@/components/dashboard/recent-quizzes";
import { AIActivity } from "@/components/dashboard/ai-activity";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { DashboardSkeleton } from "@/components/ui/loading";
import { ErrorPage } from "@/components/ui/error-state";
import { useDashboardData } from "@/hooks/use-dashboard-data";

export default function DashboardPage() {
  const {
    profile,
    recentQuizzes,
    quizStats,
    learningProgress,
    recentAgentRuns,
    loading,
    error,
    refetch
  } = useDashboardData();

  if (loading) {
    return (
      <DashboardShell title="Dashboard" subtitle="Welcome back!">
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell title="Dashboard" subtitle="Welcome back!">
        <ErrorPage
          title="Failed to load dashboard"
          message={error.message}
          onRetry={refetch}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Dashboard" subtitle="Welcome back!">
      <div className="space-y-6">
        {/* Welcome Section */}
        <WelcomeCard profile={profile} learningProgress={learningProgress} />

        {/* Stats Cards */}
        <StatsCards stats={quizStats} learningProgress={learningProgress} />

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <ProgressCard learningProgress={learningProgress} />
            <RecentQuizzes quizzes={recentQuizzes} />
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <QuickActions />
            <AIActivity agentRuns={recentAgentRuns} />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
