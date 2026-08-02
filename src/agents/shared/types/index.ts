/**
 * Core types for the StudyOS Agent Architecture
 */

// ============================================================================
// Provider Types
// ============================================================================

export type AIProvider = "openai" | "anthropic" | "gemini" | "ollama";

export interface AIProviderConfig {
  provider: AIProvider;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AICompletionOptions {
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  json?: boolean;
}

export interface AICompletionResult {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latencyMs: number;
  model: string;
  provider: AIProvider;
}

export interface AIStreamChunk {
  content: string;
  done: boolean;
}

// ============================================================================
// Agent Types
// ============================================================================

export type AgentType =
  | "orchestrator"
  | "content_analyzer"
  | "summarizer"
  | "knowledge_extractor"
  | "quiz_generator"
  | "flashcard_generator"
  | "tutor"
  | "evaluator"
  | "planner";

export type AgentStatus =
  | "idle"
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface AgentMetadata {
  name: string;
  type: AgentType;
  version: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
}

export interface AgentContext {
  userId: string;
  materialId: string;
  runId: string;
  parentRunId?: string;
  metadata?: Record<string, unknown>;
}

export interface AgentInput<T = unknown> {
  data: T;
  context: AgentContext;
}

export interface AgentOutput<T = unknown> {
  data: T;
  metadata: {
    agentType: AgentType;
    runId: string;
    startTime: Date;
    endTime: Date;
    durationMs: number;
    tokenUsage: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
    model: string;
    provider: AIProvider;
  };
}

export interface AgentError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  retryable: boolean;
}

export interface AgentLogEntry {
  timestamp: Date;
  level: "debug" | "info" | "warn" | "error";
  message: string;
  data?: Record<string, unknown>;
}

// ============================================================================
// Workflow Types
// ============================================================================

export interface WorkflowStep {
  agentType: AgentType;
  status: AgentStatus;
  startTime?: Date;
  endTime?: Date;
  error?: AgentError;
  output?: unknown;
}

export interface WorkflowState {
  id: string;
  userId: string;
  materialId: string;
  status: AgentStatus;
  currentStep: number;
  steps: WorkflowStep[];
  startTime: Date;
  endTime?: Date;
  error?: AgentError;
}

export interface WorkflowProgress {
  workflowId: string;
  currentAgent: AgentType | null;
  completedSteps: AgentType[];
  pendingSteps: AgentType[];
  progress: number; // 0-100
  status: AgentStatus;
  error?: AgentError;
}

// ============================================================================
// Content Types
// ============================================================================

export type SourceType = "text" | "file" | "url" | "youtube";

export interface ContentChunk {
  id: string;
  content: string;
  startIndex: number;
  endIndex: number;
  metadata?: {
    section?: string;
    page?: number;
    timestamp?: string;
  };
}

export interface AnalyzedContent {
  sourceType: SourceType;
  originalContent: string;
  cleanedContent: string;
  chunks: ContentChunk[];
  metadata: {
    wordCount: number;
    characterCount: number;
    language: string;
    readingTimeMinutes: number;
  };
}

export interface ContentSummary {
  title: string;
  shortSummary: string;
  detailedSummary: string;
  sections: {
    heading: string;
    summary: string;
    importance: "high" | "medium" | "low";
  }[];
  keyTakeaways: string[];
}

export interface ExtractedKnowledge {
  concepts: {
    term: string;
    definition: string;
    importance: "high" | "medium" | "low";
    relatedTerms: string[];
  }[];
  definitions: {
    term: string;
    definition: string;
    context?: string;
  }[];
  formulas: {
    name: string;
    formula: string;
    description: string;
    variables: { symbol: string; meaning: string }[];
  }[];
  keywords: {
    term: string;
    frequency: number;
    importance: "high" | "medium" | "low";
  }[];
  learningObjectives: string[];
  prerequisites: string[];
}

// ============================================================================
// Quiz Types
// ============================================================================

export type QuestionType =
  | "mcq"
  | "true_false"
  | "fill_blank"
  | "short_answer"
  | "coding";

export type DifficultyLevel = "easy" | "medium" | "hard";

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: DifficultyLevel;
  topic: string;
  hints?: string[];
  codeLanguage?: string; // For coding questions
}

export interface GeneratedQuiz {
  id: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  estimatedTimeMinutes: number;
  questions: QuizQuestion[];
  metadata: {
    totalQuestions: number;
    questionsByType: Record<QuestionType, number>;
    questionsByDifficulty: Record<DifficultyLevel, number>;
    topics: string[];
  };
}

// ============================================================================
// Flashcard Types
// ============================================================================

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  difficulty: DifficultyLevel;
  tags: string[];
  hints?: string[];
}

export interface FlashcardDeck {
  id: string;
  title: string;
  description: string;
  cards: Flashcard[];
  metadata: {
    totalCards: number;
    cardsByDifficulty: Record<DifficultyLevel, number>;
    topics: string[];
    estimatedStudyTimeMinutes: number;
  };
}

// ============================================================================
// Tutor Types
// ============================================================================

export interface TutorContext {
  content: AnalyzedContent;
  summary: ContentSummary;
  knowledge: ExtractedKnowledge;
  userHistory?: {
    questionsAsked: string[];
    topicsStudied: string[];
    weakAreas: string[];
  };
}

export interface TutorResponse {
  answer: string;
  relatedConcepts: string[];
  followUpQuestions: string[];
  resources?: {
    section: string;
    relevance: string;
  }[];
}

// ============================================================================
// Study Plan Types
// ============================================================================

export interface StudyPlanItem {
  topic: string;
  estimatedTimeMinutes: number;
  priority: "high" | "medium" | "low";
  type: "read" | "review" | "practice" | "quiz";
  description: string;
}

export interface StudyPlan {
  id: string;
  title: string;
  totalTimeMinutes: number;
  items: StudyPlanItem[];
  revisionSchedule: {
    day: number;
    topics: string[];
    activities: string[];
  }[];
  recommendations: string[];
}
