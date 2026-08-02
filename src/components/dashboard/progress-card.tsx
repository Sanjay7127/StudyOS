"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Trophy, Target, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { LearningProgress } from "@/types/database";
import { getXPProgressInLevel } from "@/lib/database/learning-progress";

interface ProgressCardProps {
  learningProgress: LearningProgress | null;
}

export function ProgressCard({ learningProgress }: ProgressCardProps) {
  const level = learningProgress?.level || 1;
  const xp = learningProgress?.xp || 0;
  const completedQuizzes = learningProgress?.completed_quizzes || 0;
  const averageScore = learningProgress?.average_score || 0;

  const xpProgress = getXPProgressInLevel(xp, level);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            Learning Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Level Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Level {level}</span>
              <span className="text-muted-foreground">
                {xpProgress.current} / {xpProgress.needed} XP
              </span>
            </div>
            <Progress value={xpProgress.percentage} className="h-3" />
            <p className="text-xs text-muted-foreground">
              {xpProgress.needed - xpProgress.current} XP to Level {level + 1}
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Quizzes</span>
              </div>
              <p className="text-2xl font-bold">{completedQuizzes}</p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </div>
            <div className="p-4 rounded-xl bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Accuracy</span>
              </div>
              <p className="text-2xl font-bold">{Number(averageScore).toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground">Average Score</p>
            </div>
          </div>

          {/* Achievements placeholder */}
          {completedQuizzes === 0 && (
            <div className="text-center py-4 px-6 rounded-xl bg-muted/30 border border-dashed border-border">
              <p className="text-sm text-muted-foreground">
                Complete your first quiz to start tracking your progress!
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
