/**
 * Learning Intelligence Type Definitions
 * Phase 5: Knowledge Graph, Weakness Detection, Study Planner, Analytics
 */

// ============================================================================
// KNOWLEDGE GRAPH TYPES
// ============================================================================

export type KnowledgeNodeType = "concept" | "definition" | "formula" | "topic";

export type KnowledgeRelationship =
  | "prerequisite"
  | "related"
  | "depends_on"
  | "part_of";

export interface KnowledgeNode {
  id: string;
  materialId?: string;
  userId: string;
  type: KnowledgeNodeType;
  name: string;
  description?: string;
  importanceScore: number; // 0-1
  masteryLevel: number; // 0-1
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeEdge {
  id: string;
  userId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationship: KnowledgeRelationship;
  strength: number; // 0-1
  createdAt: string;
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  materialId?: string;
}

// For visualization
export interface GraphNode {
  id: string;
  name: string;
  type: KnowledgeNodeType;
  mastery: number;
  importance: number;
  color?: string;
  size?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  relationship: KnowledgeRelationship;
  strength: number;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// ============================================================================
// WEAKNESS DETECTION TYPES
// ============================================================================

export type WeaknessType =
  | "incorrect_answer"
  | "low_confidence"
  | "slow_response"
  | "frequent_search";

export interface UserWeakness {
  id: string;
  userId: string;
  nodeId?: string;
  materialId?: string;
  concept: string;
  weaknessType: WeaknessType;
  frequency: number;
  severity: number; // 0-1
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
  updatedAt: string;
}

export interface WeaknessReport {
  userId: string;
  totalWeaknesses: number;
  resolvedWeaknesses: number;
  activeWeaknesses: UserWeakness[];
  byType: Record<WeaknessType, number>;
  bySeverity: {
    high: number; // severity >= 0.7
    medium: number; // severity >= 0.4
    low: number; // severity < 0.4
  };
  topConcepts: Array<{
    concept: string;
    frequency: number;
    severity: number;
  }>;
  generatedAt: string;
}

export interface WeaknessDetectionInput {
  quizAttemptId?: string;
  chatSessionId?: string;
  answers?: Array<{
    questionId: string;
    correct: boolean;
    concept?: string;
    responseTime?: number;
  }>;
  confidenceScores?: Array<{
    concept: string;
    confidence: number;
  }>;
  searchQueries?: string[];
}

// ============================================================================
// STUDY SESSION TYPES
// ============================================================================

export type StudyActivityType =
  | "quiz"
  | "flashcard"
  | "chat"
  | "reading"
  | "review";

export interface StudySession {
  id: string;
  userId: string;
  materialId?: string;
  activityType: StudyActivityType;
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
  metadata?: {
    questionsAnswered?: number;
    cardsReviewed?: number;
    messagesSent?: number;
    correctCount?: number;
  };
  createdAt: string;
}

// ============================================================================
// STUDY PLANNER TYPES
// ============================================================================

export type TaskType = "learn" | "review" | "quiz" | "flashcard" | "practice";

export type TaskPriority = "high" | "medium" | "low";

export type TaskStatus = "pending" | "in_progress" | "completed" | "skipped";

export type RevisionFrequency = "daily" | "every_2_days" | "weekly";

export interface StudyTask {
  id: string;
  userId: string;
  materialId?: string;
  nodeId?: string;
  taskType: TaskType;
  title: string;
  description?: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:MM
  durationMinutes: number;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudyPreferences {
  id: string;
  userId: string;
  availableHoursPerDay: number;
  preferredStudyTimes: string[]; // ["morning", "afternoon", "evening"]
  examDate?: string; // YYYY-MM-DD
  revisionFrequency: RevisionFrequency;
  focusAreas: string[]; // node IDs or topic names
  notificationEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DailyPlan {
  date: string;
  tasks: StudyTask[];
  totalMinutes: number;
  completedMinutes: number;
  progress: number; // 0-100
}

export interface WeeklyPlan {
  startDate: string;
  endDate: string;
  days: DailyPlan[];
  totalTasks: number;
  completedTasks: number;
}

export interface PlanGenerationInput {
  userId: string;
  startDate: string;
  endDate: string;
  preferences: StudyPreferences;
  weakNodes?: KnowledgeNode[];
  dueFlashcards?: number;
  materialIds?: string[];
}

// ============================================================================
// FLASHCARD SM-2 TYPES
// ============================================================================

export type SM2Quality = 0 | 1 | 2 | 3 | 4 | 5;

export interface SM2Result {
  easeFactor: number;
  interval: number; // days
  repetitions: number;
  nextReviewAt: string;
}

export interface FlashcardReview {
  cardId: string;
  quality: SM2Quality;
  responseTimeMs?: number;
}

export interface FlashcardStats {
  totalCards: number;
  dueToday: number;
  reviewedToday: number;
  correctToday: number;
  averageEaseFactor: number;
  averageRetention: number;
  upcomingReviews: Array<{
    date: string;
    count: number;
  }>;
}

export interface ReviewSession {
  deckId: string;
  cards: Array<{
    id: string;
    front: string;
    back: string;
    easeFactor: number;
    intervalDays: number;
    repetitions: number;
  }>;
  totalCards: number;
  currentIndex: number;
  results: FlashcardReview[];
}

// ============================================================================
// ANALYTICS TYPES
// ============================================================================

export interface DailyAnalytics {
  id: string;
  userId: string;
  date: string;
  studyTimeMinutes: number;
  questionsAnswered: number;
  correctAnswers: number;
  flashcardsReviewed: number;
  flashcardsCorrect: number;
  chatMessages: number;
  topicsStudied: string[];
  masteryChanges: Record<string, number>; // nodeId -> change
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsSummary {
  userId: string;
  period: {
    start: string;
    end: string;
    days: number;
  };
  streak: number;
  totalStudyTime: number; // minutes
  averageStudyTime: number; // minutes per day
  totalQuestions: number;
  accuracy: number; // 0-100
  flashcardsReviewed: number;
  flashcardRetention: number; // 0-100
  topicsCount: number;
  masteryProgress: number; // average mastery change
  mostStudiedTopics: Array<{
    topic: string;
    count: number;
  }>;
  dailyBreakdown: DailyAnalytics[];
}

export interface StreakInfo {
  current: number;
  longest: number;
  lastActivityDate?: string;
  isActiveToday: boolean;
}

// ============================================================================
// AI RECOMMENDATIONS TYPES
// ============================================================================

export type RecommendationType =
  | "study_next"
  | "revise"
  | "take_quiz"
  | "review_weakness";

export interface AIRecommendation {
  id: string;
  userId: string;
  type: RecommendationType;
  title: string;
  description?: string;
  priority: number; // 0-1
  materialId?: string;
  nodeId?: string;
  metadata?: {
    reason?: string;
    expectedBenefit?: string;
    estimatedTime?: number; // minutes
    relatedWeaknesses?: string[];
    aiGenerated?: boolean;
  };
  expiresAt?: string;
  actedOn: boolean;
  actedAt?: string;
  createdAt: string;
}

export interface RecommendationRefreshInput {
  userId: string;
  recentActivity?: {
    quizzes?: number;
    flashcards?: number;
    chatMessages?: number;
  };
  weaknesses?: UserWeakness[];
  lowMasteryNodes?: KnowledgeNode[];
  dueFlashcards?: number;
  preferences?: StudyPreferences;
}

export interface ReadinessEstimate {
  overall: number; // 0-100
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

// ============================================================================
// EVENT TYPES (for automatic updates)
// ============================================================================

export type LearningEventType =
  | "quiz_completed"
  | "flashcard_reviewed"
  | "chat_message"
  | "document_uploaded"
  | "session_started"
  | "session_ended";

export interface LearningEvent {
  type: LearningEventType;
  userId: string;
  timestamp: string;
  data: Record<string, unknown>;
}
