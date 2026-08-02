/**
 * Learning Intelligence Library
 * Main exports for knowledge graph, weakness detection, study planning, and analytics
 */

// Types
export * from "./types";

// Knowledge Graph
export {
  generateGraphFromMaterial,
  getGraph,
  updateNodeMastery,
} from "./graph/generator";

// Weakness Detection
export {
  detectFromQuizAttempt,
  detectFromChatSession,
  calculateSeverity,
  getWeaknesses,
  generateWeaknessReport,
  resolveWeakness,
} from "./weakness/detector";

// SM-2 Flashcards
export {
  calculateSM2,
  calculateRetention,
  getQualityDescription,
  suggestQuality,
  forecastReviews,
  calculateDailyLimit,
  DEFAULT_EASE_FACTOR,
  MIN_EASE_FACTOR,
} from "./flashcards/sm2";

// Study Planner
export {
  getPreferences,
  updatePreferences,
  generateDailyTasks,
  getTasksForDate,
  getWeeklyPlan,
  updateTaskStatus,
  getDaysUntilExam,
  cleanupOldTasks,
} from "./planner/scheduler";

// Analytics
export {
  startSession,
  endSession,
  trackEvent,
  aggregateDailyAnalytics,
  getAnalyticsSummary,
  getStreak,
  getRecentSessions,
} from "./analytics/collector";

// AI Recommendations
export {
  generateRecommendations,
  getRecommendations,
  markRecommendationActed,
  estimateReadiness,
  refreshRecommendations,
} from "./recommendations/engine";
