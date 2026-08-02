"use client";

/**
 * AI Recommendations Panel
 * Displays personalized study recommendations and readiness estimate
 */

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  BookOpen,
  RefreshCw,
  Target,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Check,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AIRecommendation {
  id: string;
  type: "study_next" | "revise" | "take_quiz" | "review_weakness";
  title: string;
  description?: string;
  priority: number;
  materialId?: string;
  nodeId?: string;
  metadata?: {
    reason?: string;
    expectedBenefit?: string;
    estimatedTime?: number;
    relatedWeaknesses?: string[];
  };
  actedOn: boolean;
  createdAt: string;
}

interface ReadinessEstimate {
  overall: number;
  byTopic: Array<{
    topic: string;
    readiness: number;
  }>;
  factors: {
    mastery: number;
    weaknessCount: number;
    studyTime: number;
    daysToExam?: number;
  };
  recommendations: string[];
}

const TYPE_STYLES: Record<string, { icon: typeof BookOpen; color: string; bg: string }> = {
  study_next: {
    icon: BookOpen,
    color: "text-blue-500",
    bg: "bg-blue-100 dark:bg-blue-900/30",
  },
  revise: {
    icon: RefreshCw,
    color: "text-purple-500",
    bg: "bg-purple-100 dark:bg-purple-900/30",
  },
  take_quiz: {
    icon: Target,
    color: "text-green-500",
    bg: "bg-green-100 dark:bg-green-900/30",
  },
  review_weakness: {
    icon: AlertCircle,
    color: "text-orange-500",
    bg: "bg-orange-100 dark:bg-orange-900/30",
  },
};

export function RecommendationPanel() {
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [readiness, setReadiness] = useState<ReadinessEstimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [recsRes, readinessRes] = await Promise.all([
        fetch("/api/learning/recommendations"),
        fetch("/api/learning/recommendations?type=readiness"),
      ]);

      if (recsRes.ok) {
        const data = await recsRes.json();
        setRecommendations(data.recommendations || []);
      }

      if (readinessRes.ok) {
        const data = await readinessRes.json();
        setReadiness(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshRecommendations = async () => {
    try {
      setRefreshing(true);
      const response = await fetch("/api/learning/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeAI: true }),
      });

      if (response.ok) {
        const data = await response.json();
        setRecommendations(data.recommendations || []);
      }
    } catch (error) {
      console.error("Failed to refresh recommendations:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const markActed = async (id: string) => {
    try {
      await fetch("/api/learning/recommendations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: id }),
      });

      setRecommendations((prev) =>
        prev.map((rec) => (rec.id === id ? { ...rec, actedOn: true } : rec))
      );
    } catch (error) {
      console.error("Failed to mark recommendation:", error);
    }
  };

  const getReadinessColor = (value: number) => {
    if (value >= 80) return "text-green-500";
    if (value >= 60) return "text-blue-500";
    if (value >= 40) return "text-yellow-500";
    return "text-red-500";
  };

  const getReadinessGradient = (value: number) => {
    if (value >= 80) return "from-green-500 to-emerald-500";
    if (value >= 60) return "from-blue-500 to-cyan-500";
    if (value >= 40) return "from-yellow-500 to-orange-500";
    return "from-red-500 to-orange-500";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            AI Recommendations
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Personalized suggestions to optimize your learning
          </p>
        </div>

        <button
          onClick={refreshRecommendations}
          disabled={refreshing}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Readiness Indicator */}
        <Card className="lg:row-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Exam Readiness
            </CardTitle>
          </CardHeader>
          <CardContent>
            {readiness ? (
              <div className="space-y-6">
                {/* Overall Score */}
                <div className="text-center">
                  <div className="relative inline-flex items-center justify-center">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-gray-200 dark:text-gray-700"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${readiness.overall * 3.52} 352`}
                        className={getReadinessColor(readiness.overall)}
                      />
                    </svg>
                    <div className="absolute">
                      <div className={`text-3xl font-bold ${getReadinessColor(readiness.overall)}`}>
                        {readiness.overall}%
                      </div>
                      <div className="text-xs text-gray-500">Ready</div>
                    </div>
                  </div>
                </div>

                {/* Factors */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Contributing Factors
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Mastery Level</span>
                      <span className="font-medium">{Math.round(readiness.factors.mastery * 100)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Active Weaknesses</span>
                      <span className="font-medium">{readiness.factors.weaknessCount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Study Time (hrs)</span>
                      <span className="font-medium">{Math.round(readiness.factors.studyTime / 60)}</span>
                    </div>
                    {readiness.factors.daysToExam !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Days to Exam</span>
                        <span className="font-medium">{readiness.factors.daysToExam}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Topic Readiness */}
                {readiness.byTopic.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      By Topic
                    </h4>
                    <div className="space-y-2">
                      {readiness.byTopic.slice(0, 5).map((topic) => (
                        <div key={topic.topic}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600 dark:text-gray-400 truncate">
                              {topic.topic}
                            </span>
                            <span className={`font-medium ${getReadinessColor(topic.readiness)}`}>
                              {topic.readiness}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full bg-gradient-to-r ${getReadinessGradient(topic.readiness)}`}
                              style={{ width: `${topic.readiness}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Suggestions */}
                {readiness.recommendations.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Suggestions
                    </h4>
                    <ul className="space-y-1">
                      {readiness.recommendations.map((rec, i) => (
                        <li key={i} className="text-sm text-gray-500 flex items-start gap-2">
                          <ArrowRight className="w-3 h-3 mt-1 flex-shrink-0 text-primary" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Complete more activities to see readiness</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recommendations List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">What to Study Next</CardTitle>
          </CardHeader>
          <CardContent>
            {recommendations.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No recommendations yet</p>
                <p className="text-sm mt-1">Upload materials and complete activities to get personalized suggestions</p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {recommendations.map((rec, index) => {
                    const style = TYPE_STYLES[rec.type];
                    const Icon = style?.icon || BookOpen;

                    return (
                      <motion.div
                        key={rec.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ delay: index * 0.05 }}
                        className={`p-4 rounded-lg border ${
                          rec.actedOn
                            ? "bg-gray-50 dark:bg-gray-800/50 opacity-60"
                            : "bg-white dark:bg-gray-800 hover:shadow-md"
                        } transition-shadow`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-lg ${style?.bg || "bg-gray-100"}`}>
                            <Icon className={`w-5 h-5 ${style?.color || "text-gray-500"}`} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${style?.bg || "bg-gray-100"} ${
                                  style?.color || "text-gray-500"
                                }`}
                              >
                                {rec.type.replace("_", " ")}
                              </span>
                              {rec.metadata?.estimatedTime && (
                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {rec.metadata.estimatedTime} min
                                </span>
                              )}
                            </div>
                            <h3 className="font-medium text-gray-900 dark:text-white mt-1">
                              {rec.title}
                            </h3>
                            {rec.description && (
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {rec.description}
                              </p>
                            )}
                            {rec.metadata?.reason && (
                              <p className="text-xs text-gray-400 mt-2 italic">
                                {rec.metadata.reason}
                              </p>
                            )}
                          </div>

                          {!rec.actedOn && (
                            <button
                              onClick={() => markActed(rec.id)}
                              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                              title="Mark as done"
                            >
                              <Check className="w-5 h-5 text-green-500" />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
