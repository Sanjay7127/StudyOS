"use client";

/**
 * Weakness Report Component
 * Displays detected learning weaknesses and resolution progress
 */

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  XCircle,
  TrendingDown,
  Target,
  RefreshCw,
  Filter,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface UserWeakness {
  id: string;
  concept: string;
  weaknessType: "incorrect_answer" | "low_confidence" | "slow_response" | "frequent_search";
  frequency: number;
  severity: number;
  lastOccurred: string;
  resolved: boolean;
  resolvedAt?: string;
  metadata?: {
    quizIds?: string[];
    questionIds?: string[];
    responseTimes?: number[];
    searchQueries?: string[];
  };
  createdAt: string;
}

interface WeaknessReport {
  userId: string;
  totalWeaknesses: number;
  resolvedWeaknesses: number;
  activeWeaknesses: UserWeakness[];
  byType: Record<string, number>;
  bySeverity: {
    high: number;
    medium: number;
    low: number;
  };
  topConcepts: Array<{
    concept: string;
    frequency: number;
    severity: number;
  }>;
  generatedAt: string;
}

const TYPE_INFO: Record<string, { icon: typeof AlertTriangle; label: string; color: string }> = {
  incorrect_answer: {
    icon: XCircle,
    label: "Incorrect Answers",
    color: "text-red-500",
  },
  low_confidence: {
    icon: TrendingDown,
    label: "Low Confidence",
    color: "text-orange-500",
  },
  slow_response: {
    icon: Clock,
    label: "Slow Response",
    color: "text-yellow-500",
  },
  frequent_search: {
    icon: Search,
    label: "Frequent Searches",
    color: "text-blue-500",
  },
};

const SEVERITY_COLORS = {
  high: "bg-red-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
};

export function WeaknessReportPanel() {
  const [report, setReport] = useState<WeaknessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showResolved, setShowResolved] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/learning/weaknesses?type=report");
      if (response.ok) {
        const data = await response.json();
        setReport(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const markResolved = async (id: string) => {
    try {
      await fetch("/api/learning/weaknesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weaknessId: id, resolved: true }),
      });

      // Update local state
      if (report) {
        setReport({
          ...report,
          resolvedWeaknesses: report.resolvedWeaknesses + 1,
          activeWeaknesses: report.activeWeaknesses.map((w) =>
            w.id === id ? { ...w, resolved: true, resolvedAt: new Date().toISOString() } : w
          ),
        });
      }
    } catch (error) {
      console.error("Failed to mark weakness:", error);
    }
  };

  const detectWeaknesses = async () => {
    try {
      setLoading(true);
      await fetch("/api/learning/weaknesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "detect" }),
      });
      await loadReport();
    } catch (error) {
      console.error("Failed to detect weaknesses:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityLabel = (severity: number): "high" | "medium" | "low" => {
    if (severity >= 0.7) return "high";
    if (severity >= 0.4) return "medium";
    return "low";
  };

  const filteredWeaknesses = report?.activeWeaknesses.filter((w) => {
    if (!showResolved && w.resolved) return false;
    if (filter === "all") return true;
    return w.weaknessType === filter;
  }) || [];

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
            <AlertTriangle className="w-6 h-6 text-orange-500" />
            Weakness Report
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Track and resolve your learning gaps
          </p>
        </div>

        <button
          onClick={detectWeaknesses}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Re-analyze
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-3xl font-bold text-orange-500">
              {(report?.totalWeaknesses || 0) - (report?.resolvedWeaknesses || 0)}
            </div>
            <p className="text-sm text-gray-500">Active Weaknesses</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-3xl font-bold text-green-500">
              {report?.resolvedWeaknesses || 0}
            </div>
            <p className="text-sm text-gray-500">Resolved</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-3xl font-bold text-red-500">
              {report?.bySeverity.high || 0}
            </div>
            <p className="text-sm text-gray-500">High Severity</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-3xl font-bold text-primary">
              {report?.topConcepts.length || 0}
            </div>
            <p className="text-sm text-gray-500">Concepts Affected</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Weakness List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Weaknesses</CardTitle>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-gray-500">
                  <input
                    type="checkbox"
                    checked={showResolved}
                    onChange={(e) => setShowResolved(e.target.checked)}
                    className="rounded"
                  />
                  Show resolved
                </label>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="px-2 py-1 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                >
                  <option value="all">All Types</option>
                  {Object.entries(TYPE_INFO).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredWeaknesses.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No weaknesses found</p>
                <p className="text-sm mt-1">Complete quizzes and activities to detect learning gaps</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {filteredWeaknesses.map((weakness, index) => {
                    const typeInfo = TYPE_INFO[weakness.weaknessType];
                    const Icon = typeInfo?.icon || AlertTriangle;
                    const severityLabel = getSeverityLabel(weakness.severity);
                    const isExpanded = expandedId === weakness.id;

                    return (
                      <motion.div
                        key={weakness.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ delay: index * 0.03 }}
                        className={`border rounded-lg overflow-hidden ${
                          weakness.resolved ? "opacity-60" : ""
                        }`}
                      >
                        <div
                          className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          onClick={() => setExpandedId(isExpanded ? null : weakness.id)}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg bg-gray-100 dark:bg-gray-800`}>
                              <Icon className={`w-4 h-4 ${typeInfo?.color || "text-gray-500"}`} />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-gray-900 dark:text-white">
                                  {weakness.concept}
                                </h3>
                                {weakness.resolved && (
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                <span className={typeInfo?.color}>{typeInfo?.label}</span>
                                <span>Occurred {weakness.frequency}x</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-white ${SEVERITY_COLORS[severityLabel]}`}
                                >
                                  {severityLabel}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {!weakness.resolved && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markResolved(weakness.id);
                                  }}
                                  className="p-1.5 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg"
                                  title="Mark as resolved"
                                >
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                </button>
                              )}
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: "auto" }}
                              exit={{ height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 pb-4 pt-2 border-t bg-gray-50 dark:bg-gray-800/50">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <p className="text-gray-500">Severity Score</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full ${SEVERITY_COLORS[severityLabel]}`}
                                          style={{ width: `${weakness.severity * 100}%` }}
                                        />
                                      </div>
                                      <span className="font-medium">
                                        {Math.round(weakness.severity * 100)}%
                                      </span>
                                    </div>
                                  </div>
                                  <div>
                                    <p className="text-gray-500">Last Occurred</p>
                                    <p className="font-medium">
                                      {new Date(weakness.lastOccurred).toLocaleDateString()}
                                    </p>
                                  </div>
                                  {weakness.metadata?.responseTimes && (
                                    <div>
                                      <p className="text-gray-500">Avg Response Time</p>
                                      <p className="font-medium">
                                        {Math.round(
                                          weakness.metadata.responseTimes.reduce((a, b) => a + b, 0) /
                                            weakness.metadata.responseTimes.length / 1000
                                        )}s
                                      </p>
                                    </div>
                                  )}
                                  {weakness.metadata?.searchQueries && (
                                    <div className="col-span-2">
                                      <p className="text-gray-500">Related Searches</p>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {weakness.metadata.searchQueries.slice(0, 5).map((q, i) => (
                                          <span
                                            key={i}
                                            className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-xs"
                                          >
                                            {q}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Concepts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Problem Areas</CardTitle>
          </CardHeader>
          <CardContent>
            {report?.topConcepts && report.topConcepts.length > 0 ? (
              <div className="space-y-4">
                {report.topConcepts.slice(0, 8).map((concept, index) => {
                  const severityLabel = getSeverityLabel(concept.severity);
                  return (
                    <motion.div
                      key={concept.concept}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {concept.concept}
                        </span>
                        <span className="text-xs text-gray-500">{concept.frequency}x</span>
                      </div>
                      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${SEVERITY_COLORS[severityLabel]}`}
                          style={{ width: `${concept.severity * 100}%` }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Target className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No problem areas detected</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* By Type Distribution */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">Weakness Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(TYPE_INFO).map(([type, info]) => {
                const Icon = info.icon;
                const count = report?.byType[type] || 0;
                return (
                  <div
                    key={type}
                    className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={`w-5 h-5 ${info.color}`} />
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {info.label}
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">
                      {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
