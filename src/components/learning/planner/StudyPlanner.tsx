"use client";

/**
 * Study Planner Component
 * AI-powered daily study schedule with task management
 */

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings,
  Sparkles,
  BookOpen,
  Brain,
  Target,
  Layers,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, addDays, startOfWeek, isSameDay, isToday } from "date-fns";

interface StudyTask {
  id: string;
  taskType: "learn" | "review" | "quiz" | "flashcard" | "practice";
  title: string;
  description?: string;
  scheduledDate: string;
  scheduledTime?: string;
  durationMinutes: number;
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "completed" | "skipped";
  materialId?: string;
  completedAt?: string;
}

interface DailyPlan {
  date: string;
  tasks: StudyTask[];
  totalMinutes: number;
  completedMinutes: number;
  progress: number;
}

interface StudyPreferences {
  availableHoursPerDay: number;
  preferredStudyTimes: string[];
  examDate?: string;
  revisionFrequency: "daily" | "every_2_days" | "weekly";
  notificationEnabled: boolean;
}

const TASK_ICONS: Record<string, typeof BookOpen> = {
  learn: BookOpen,
  review: RefreshCw,
  quiz: Target,
  flashcard: Brain,
  practice: Layers,
};

const TASK_COLORS: Record<string, string> = {
  learn: "bg-blue-500",
  review: "bg-purple-500",
  quiz: "bg-green-500",
  flashcard: "bg-orange-500",
  practice: "bg-cyan-500",
};

const PRIORITY_STYLES: Record<string, string> = {
  high: "border-l-4 border-l-red-500",
  medium: "border-l-4 border-l-yellow-500",
  low: "border-l-4 border-l-gray-300",
};

export function StudyPlanner() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [dailyPlan, setDailyPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<StudyPreferences | null>(null);

  const loadDailyPlan = useCallback(async () => {
    try {
      setLoading(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const response = await fetch(`/api/learning/planner?type=daily&date=${dateStr}`);
      if (response.ok) {
        const data = await response.json();
        setDailyPlan(data);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  const loadPreferences = useCallback(async () => {
    try {
      const response = await fetch("/api/learning/planner?type=preferences");
      if (response.ok) {
        const data = await response.json();
        setPreferences(data);
      }
    } catch {
      // Preferences load error - ignore silently
    }
  }, []);

  useEffect(() => {
    loadDailyPlan();
    loadPreferences();
  }, [loadDailyPlan, loadPreferences]);

  const generateTasks = async () => {
    try {
      setGenerating(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const response = await fetch("/api/learning/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          date: dateStr,
        }),
      });

      if (response.ok) {
        await loadDailyPlan();
      }
    } catch (error) {
      console.error("Failed to generate tasks:", error);
    } finally {
      setGenerating(false);
    }
  };

  const updateTaskStatus = async (taskId: string, status: StudyTask["status"]) => {
    try {
      await fetch("/api/learning/planner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, status }),
      });

      // Update local state
      if (dailyPlan) {
        setDailyPlan({
          ...dailyPlan,
          tasks: dailyPlan.tasks.map((task) =>
            task.id === taskId
              ? { ...task, status, completedAt: status === "completed" ? new Date().toISOString() : undefined }
              : task
          ),
        });
      }
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const navigateWeek = (direction: "prev" | "next") => {
    const newStart = addDays(weekStart, direction === "next" ? 7 : -7);
    setWeekStart(newStart);
    setSelectedDate(newStart);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Study Planner
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            AI-powered personalized study schedule
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowPreferences(!showPreferences)}
            className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
            title="Preferences"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button
            onClick={generateTasks}
            disabled={generating}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
          >
            {generating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Generate Tasks
          </button>
        </div>
      </div>

      {/* Week Navigation */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => navigateWeek("prev")}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="font-medium text-gray-900 dark:text-white">
              {format(weekStart, "MMMM yyyy")}
            </h2>
            <button
              onClick={() => navigateWeek("next")}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={`p-3 rounded-lg text-center transition-colors ${
                  isSameDay(day, selectedDate)
                    ? "bg-primary text-white"
                    : isToday(day)
                    ? "bg-primary/10 text-primary"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <div className="text-xs font-medium opacity-70">
                  {format(day, "EEE")}
                </div>
                <div className="text-lg font-bold">{format(day, "d")}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Preferences Panel */}
      <AnimatePresence>
        {showPreferences && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Study Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Available Hours Per Day
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      max="12"
                      step="0.5"
                      defaultValue={preferences?.availableHoursPerDay || 2}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Exam Date (Optional)
                    </label>
                    <input
                      type="date"
                      defaultValue={preferences?.examDate || ""}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Revision Frequency
                    </label>
                    <select
                      defaultValue={preferences?.revisionFrequency || "daily"}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                    >
                      <option value="daily">Daily</option>
                      <option value="every_2_days">Every 2 Days</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Preferred Study Times
                    </label>
                    <div className="flex gap-2">
                      {["morning", "afternoon", "evening"].map((time) => (
                        <label key={time} className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            defaultChecked={preferences?.preferredStudyTimes?.includes(time)}
                            className="rounded"
                          />
                          <span className="text-sm capitalize">{time}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Tasks */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                {format(selectedDate, "EEEE, MMMM d")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-48">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : !dailyPlan || dailyPlan.tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-gray-500">
                  <Calendar className="w-12 h-12 mb-4 opacity-50" />
                  <p>No tasks scheduled for this day</p>
                  <button
                    onClick={generateTasks}
                    disabled={generating}
                    className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 text-sm flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate Tasks
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {dailyPlan.tasks.map((task, index) => {
                    const Icon = TASK_ICONS[task.taskType] || BookOpen;
                    const isCompleted = task.status === "completed";

                    return (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className={`p-4 rounded-lg bg-gray-50 dark:bg-gray-800 ${PRIORITY_STYLES[task.priority]} ${
                          isCompleted ? "opacity-60" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() =>
                              updateTaskStatus(
                                task.id,
                                isCompleted ? "pending" : "completed"
                              )
                            }
                            className="mt-1"
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            ) : (
                              <Circle className="w-5 h-5 text-gray-400 hover:text-primary" />
                            )}
                          </button>

                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <div
                                className={`p-1.5 rounded ${TASK_COLORS[task.taskType]}`}
                              >
                                <Icon className="w-3 h-3 text-white" />
                              </div>
                              <span
                                className={`text-xs font-medium uppercase ${
                                  TASK_COLORS[task.taskType].replace("bg-", "text-")
                                }`}
                              >
                                {task.taskType}
                              </span>
                            </div>
                            <h3
                              className={`font-medium mt-1 ${
                                isCompleted ? "line-through text-gray-500" : "text-gray-900 dark:text-white"
                              }`}
                            >
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                              {task.scheduledTime && (
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {task.scheduledTime}
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {task.durationMinutes} min
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Daily Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Daily Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dailyPlan && dailyPlan.tasks.length > 0 ? (
              <>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Progress</span>
                    <span className="font-medium">{dailyPlan.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${dailyPlan.progress}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="text-2xl font-bold text-primary">
                      {dailyPlan.completedMinutes}
                    </div>
                    <p className="text-xs text-gray-500">Minutes Done</p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {dailyPlan.totalMinutes}
                    </div>
                    <p className="text-xs text-gray-500">Total Minutes</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Task Types
                  </p>
                  <div className="space-y-2">
                    {Object.entries(
                      dailyPlan.tasks.reduce((acc, task) => {
                        acc[task.taskType] = (acc[task.taskType] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).map(([type, count]) => {
                      const Icon = TASK_ICONS[type] || BookOpen;
                      return (
                        <div key={type} className="flex items-center gap-2 text-sm">
                          <div className={`p-1 rounded ${TASK_COLORS[type]}`}>
                            <Icon className="w-3 h-3 text-white" />
                          </div>
                          <span className="capitalize text-gray-600 dark:text-gray-400">
                            {type}
                          </span>
                          <span className="ml-auto font-medium">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No tasks for this day</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
