"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Clock,
  Search,
  Filter,
  MoreHorizontal,
  Play,
  Download,
  Trash2,
  Eye,
  Calendar,
  TrendingUp,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const quizHistory = [
  {
    id: 1,
    title: "Introduction to Machine Learning",
    subject: "Computer Science",
    questions: 15,
    difficulty: "Medium",
    createdAt: "2024-01-15",
    score: 85,
    status: "completed",
    attempts: 3,
  },
  {
    id: 2,
    title: "Organic Chemistry Basics",
    subject: "Chemistry",
    questions: 20,
    difficulty: "Hard",
    createdAt: "2024-01-14",
    score: null,
    status: "pending",
    attempts: 0,
  },
  {
    id: 3,
    title: "World War II History",
    subject: "History",
    questions: 10,
    difficulty: "Easy",
    createdAt: "2024-01-13",
    score: 92,
    status: "completed",
    attempts: 1,
  },
  {
    id: 4,
    title: "Calculus: Derivatives",
    subject: "Mathematics",
    questions: 12,
    difficulty: "Medium",
    createdAt: "2024-01-12",
    score: 78,
    status: "completed",
    attempts: 2,
  },
  {
    id: 5,
    title: "English Literature: Shakespeare",
    subject: "Literature",
    questions: 15,
    difficulty: "Medium",
    createdAt: "2024-01-10",
    score: 88,
    status: "completed",
    attempts: 1,
  },
];

const getDifficultyColor = (difficulty: string): BadgeProps["variant"] => {
  switch (difficulty) {
    case "Easy":
      return "success";
    case "Medium":
      return "warning";
    case "Hard":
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
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function HistoryPage() {
  return (
    <DashboardShell title="Quiz History" subtitle="View and manage your past quizzes">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          {[
            { label: "Total Quizzes", value: "24", icon: FileText },
            { label: "Completed", value: "18", icon: TrendingUp },
            { label: "Avg. Score", value: "85%", icon: TrendingUp },
            { label: "This Week", value: "5", icon: Calendar },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card>
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <stat.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <label htmlFor="history-search" className="sr-only">Search quizzes</label>
                <Input
                  id="history-search"
                  type="search"
                  placeholder="Search quizzes..."
                  className="pl-10 bg-muted/50"
                />
              </div>
              <Button variant="outline" className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quiz List */}
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All Quizzes</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4">
            <motion.div
              variants={container}
              initial="hidden"
              animate="show"
              className="space-y-4"
            >
              {quizHistory.map((quiz) => (
                <motion.div key={quiz.id} variants={item}>
                  <Card className="card-hover">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                            <FileText className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{quiz.title}</h3>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <span>{quiz.subject}</span>
                              <span>•</span>
                              <span>{quiz.questions} questions</span>
                              <span>•</span>
                              <Clock className="h-3 w-3" />
                              <span>{quiz.createdAt}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <Badge variant={getDifficultyColor(quiz.difficulty)}>
                            {quiz.difficulty}
                          </Badge>

                          {quiz.status === "completed" && quiz.score !== null && (
                            <div className="text-right">
                              <span className="text-2xl font-bold text-primary">
                                {quiz.score}%
                              </span>
                              <p className="text-xs text-muted-foreground">
                                {quiz.attempts} attempt{quiz.attempts !== 1 ? "s" : ""}
                              </p>
                            </div>
                          )}

                          {quiz.status === "pending" && (
                            <Button size="sm" variant="gradient">
                              <Play className="h-4 w-4 mr-1" />
                              Start
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={`More options for ${quiz.title}`}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Play className="mr-2 h-4 w-4" />
                                Retake Quiz
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="mr-2 h-4 w-4" />
                                Export PDF
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          </TabsContent>

          <TabsContent value="completed" className="mt-4">
            <p className="text-muted-foreground text-center py-8">
              Showing completed quizzes...
            </p>
          </TabsContent>

          <TabsContent value="pending" className="mt-4">
            <p className="text-muted-foreground text-center py-8">
              Showing pending quizzes...
            </p>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardShell>
  );
}
