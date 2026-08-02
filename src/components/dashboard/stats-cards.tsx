"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { FileText, CheckCircle, TrendingUp, Clock, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { LearningProgress } from "@/types/database";

interface QuizStats {
  total: number;
  completed: number;
  pending: number;
  averageScore: number;
}

interface StatsCardsProps {
  stats: QuizStats;
  learningProgress: LearningProgress | null;
}

type ChangeType = "positive" | "negative" | "neutral";

interface StatItem {
  name: string;
  value: string;
  change: string;
  changeType: ChangeType;
  icon: React.ElementType;
  color: string;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function StatsCards({ stats, learningProgress }: StatsCardsProps) {
  const statItems: StatItem[] = [
    {
      name: "Total Quizzes",
      value: stats.total.toString(),
      change: stats.completed > 0 ? `${stats.completed} completed` : "None yet",
      changeType: "neutral",
      icon: FileText,
      color: "from-violet-500 to-purple-600",
    },
    {
      name: "Completed",
      value: stats.completed.toString(),
      change: stats.pending > 0 ? `${stats.pending} pending` : "All done!",
      changeType: stats.pending > 0 ? "neutral" : "positive",
      icon: CheckCircle,
      color: "from-emerald-500 to-teal-600",
    },
    {
      name: "Avg. Score",
      value: `${stats.averageScore}%`,
      change: stats.averageScore >= 80 ? "Great job!" : "Keep learning!",
      changeType: stats.averageScore >= 80 ? "positive" : "neutral",
      icon: TrendingUp,
      color: "from-blue-500 to-cyan-600",
    },
    {
      name: "Day Streak",
      value: learningProgress?.streak.toString() || "0",
      change: learningProgress?.streak ? "Keep it up!" : "Start today!",
      changeType: learningProgress?.streak ? "positive" : "neutral",
      icon: Flame,
      color: "from-amber-500 to-orange-600",
    },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
    >
      {statItems.map((stat) => (
        <motion.div key={stat.name} variants={item}>
          <Card className="card-hover border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.name}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p
                    className={`text-xs ${
                      stat.changeType === "positive"
                        ? "text-emerald-500"
                        : stat.changeType === "negative"
                        ? "text-red-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {stat.change}
                  </p>
                </div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} shadow-lg`}
                >
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
