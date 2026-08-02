"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, Clock, Play, ChevronRight, MoreHorizontal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeTime } from "@/lib/utils";
import type { Quiz } from "@/types/database";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RecentQuizzesProps {
  quizzes: Quiz[];
}

const getDifficultyVariant = (difficulty: string) => {
  switch (difficulty) {
    case "easy":
      return "success";
    case "medium":
      return "warning";
    case "hard":
      return "destructive";
    default:
      return "secondary";
  }
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0 },
};

export function RecentQuizzes({ quizzes }: RecentQuizzesProps) {
  if (quizzes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Recent Quizzes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={FileText}
            title="No quizzes yet"
            description="Create your first quiz to start learning!"
            action={{
              label: "Create Quiz",
              onClick: () => window.location.href = "/workspace",
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Recent Quizzes
          </CardTitle>
          <Link href="/history">
            <Button variant="ghost" size="sm">
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {quizzes.map((quiz) => (
              <motion.div
                key={quiz.id}
                variants={item}
                className="flex items-center justify-between p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium line-clamp-1">{quiz.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span>{quiz.total_questions} questions</span>
                      <span>•</span>
                      <Clock className="h-3 w-3" />
                      <span>{formatRelativeTime(new Date(quiz.created_at))}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant={getDifficultyVariant(quiz.difficulty) as "success" | "warning" | "destructive" | "secondary"}>
                    {quiz.difficulty}
                  </Badge>

                  {quiz.status === "completed" && quiz.score !== null && (
                    <span className="text-lg font-bold text-primary">
                      {quiz.score}%
                    </span>
                  )}

                  {quiz.status === "pending" && (
                    <Link href={`/quiz/${quiz.id}`}>
                      <Button size="sm" variant="gradient">
                        <Play className="h-3 w-3 mr-1" />
                        Start
                      </Button>
                    </Link>
                  )}

                  {quiz.status === "in_progress" && (
                    <Link href={`/quiz/${quiz.id}`}>
                      <Button size="sm" variant="outline">
                        Continue
                      </Button>
                    </Link>
                  )}

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`More options for ${quiz.title}`}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>View Details</DropdownMenuItem>
                      {quiz.status === "completed" && (
                        <DropdownMenuItem>Retake Quiz</DropdownMenuItem>
                      )}
                      <DropdownMenuItem className="text-destructive">
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
