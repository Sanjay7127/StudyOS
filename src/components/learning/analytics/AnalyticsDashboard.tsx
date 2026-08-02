"use client";

/**
 * Analytics Dashboard Component
 * Displays learning metrics, charts, and progress
 */

import { useState, useEffect, useCallback, useMemo, memo } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Flame,
  Target,
  Clock,
  Brain,
  Award,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AnalyticsSummary {
  streak: number;
  totalStudyTime: number;
  averageStudyTime: number;
  totalQuestions: number;
  accuracy: number;
  flashcardsReviewed: number;
  flashcardRetention: number;
  topicsCount: number;
  dailyBreakdown: Array<{
    date: string;
    studyTimeMinutes: number;
    questionsAnswered: number;
    correctAnswers: number;
  }>;
  progress?: {
    xp: number;
    level: number;
    completedQuizzes: number;
    averageScore: number;
  };
}

interface StreakInfo {
  current: number;
  longest: number;
  isActiveToday: boolean;
}

// Static data moved outside component to avoid recreation on each render
const MASTERY_DATA = [
  { name: "Mastered", value: 35, color: "#10B981" },
  { name: "Learning", value: 45, color: "#6366F1" },
  { name: "Needs Review", value: 20, color: "#F59E0B" },
];

function AnalyticsDashboardInner() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(7);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);

      const [summaryRes, streakRes] = await Promise.all([
        fetch(`/api/learning/analytics?type=summary&days=${timeRange}`),
        fetch("/api/learning/analytics?type=streak"),
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setAnalytics(data);
      }

      if (streakRes.ok) {
        const data = await streakRes.json();
        setStreak(data);
      }
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Memoize stats to avoid recalculation on every render
  const stats = useMemo(() => [
    {
      label: "Study Streak",
      value: streak?.current || 0,
      suffix: "days",
      icon: Flame,
      color: "text-orange-500",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      label: "Total Study Time",
      value: Math.round((analytics?.totalStudyTime || 0) / 60),
      suffix: "hrs",
      icon: Clock,
      color: "text-blue-500",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      label: "Quiz Accuracy",
      value: analytics?.accuracy || 0,
      suffix: "%",
      icon: Target,
      color: "text-green-500",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
    {
      label: "XP Earned",
      value: analytics?.progress?.xp || 0,
      suffix: "",
      icon: Zap,
      color: "text-purple-500",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
  ], [streak?.current, analytics?.totalStudyTime, analytics?.accuracy, analytics?.progress?.xp]);

  // Memoize chart data transformation
  const chartData = useMemo(() => (analytics?.dailyBreakdown || [])
    .slice(-timeRange)
    .map((d) => ({
      date: new Date(d.date).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      studyTime: d.studyTimeMinutes,
      questions: d.questionsAnswered,
      correct: d.correctAnswers,
    })), [analytics?.dailyBreakdown, timeRange]);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Learning Analytics
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Track your progress and study patterns
          </p>
        </div>

        <div className="flex gap-2">
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              onClick={() => setTimeRange(days as 7 | 14 | 30)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                timeRange === days
                  ? "bg-primary text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stat.value.toLocaleString()}
                      <span className="text-sm font-normal text-gray-500 ml-1">
                        {stat.suffix}
                      </span>
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Study Time Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Study Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="studyTimeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    className="text-gray-500"
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    className="text-gray-500"
                    tickFormatter={(value) => `${value}m`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--background)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                    }}
                    formatter={(value) => [`${value} min`, "Study Time"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="studyTime"
                    stroke="#6366F1"
                    strokeWidth={2}
                    fill="url(#studyTimeGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Mastery Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-500" />
              Topic Mastery
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={MASTERY_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {MASTERY_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Topics"]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {MASTERY_DATA.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quiz Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-green-500" />
            Quiz Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--background)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="correct" name="Correct" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="questions" name="Total" fill="#6B7280" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Progress & Achievements */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Level Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" />
              Level Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center mb-4">
              <div className="text-5xl font-bold text-primary">
                {analytics?.progress?.level || 1}
              </div>
              <p className="text-gray-500">Current Level</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">XP Progress</span>
                <span className="font-medium">
                  {(analytics?.progress?.xp || 0) % 1000} / 1000
                </span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary to-cyan-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${((analytics?.progress?.xp || 0) % 1000) / 10}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Streak Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              Study Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center mb-4">
              <div className="text-5xl font-bold text-orange-500">
                {streak?.current || 0}
              </div>
              <p className="text-gray-500">Day Streak</p>
            </div>

            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div>
                <p className="text-sm text-gray-500">Longest Streak</p>
                <p className="font-bold">{streak?.longest || 0} days</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Today</p>
                <p className={`font-bold ${streak?.isActiveToday ? "text-green-500" : "text-gray-400"}`}>
                  {streak?.isActiveToday ? "Active" : "Not Started"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Export memoized component to prevent unnecessary re-renders
export const AnalyticsDashboard = memo(AnalyticsDashboardInner);
