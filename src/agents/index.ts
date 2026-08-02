/**
 * StudyOS Agentic AI Architecture
 *
 * Multi-agent system for intelligent study material processing
 *
 * Workflow:
 * 1. Content Analyzer - Parse, clean, chunk content
 * 2. Summarizer - Create structured summaries
 * 3. Knowledge Extractor - Extract concepts, definitions, formulas
 * 4. Quiz Generator - Generate various question types
 * 5. Flashcard Generator - Create study flashcards
 * 6. Planner - Create personalized study plans
 * 7. Tutor - Interactive tutoring (on-demand)
 * 8. Evaluator - Evaluate quiz answers (on-demand)
 */

// Shared types and utilities
export * from "./shared";

// Individual agents
export {
  ContentAnalyzerAgent,
  createContentAnalyzerAgent,
  type ContentAnalyzerInput,
  type ContentAnalyzerOutput,
} from "./content-analyzer";

export {
  SummarizerAgent,
  createSummarizerAgent,
  type SummarizerInput,
  type SummarizerOutput,
} from "./summarizer";

export {
  KnowledgeExtractorAgent,
  createKnowledgeExtractorAgent,
  type KnowledgeExtractorInput,
  type KnowledgeExtractorOutput,
} from "./knowledge-extractor";

export {
  QuizGeneratorAgent,
  createQuizGeneratorAgent,
  type QuizGeneratorInput,
  type QuizGeneratorOutput,
} from "./quiz-generator";

export {
  FlashcardGeneratorAgent,
  createFlashcardGeneratorAgent,
  type FlashcardGeneratorInput,
  type FlashcardGeneratorOutput,
} from "./flashcard-generator";

export {
  TutorAgent,
  createTutorAgent,
  type TutorInput,
  type TutorOutput,
} from "./tutor";

export {
  EvaluatorAgent,
  createEvaluatorAgent,
  type EvaluatorInput,
  type EvaluatorOutput,
  type AnswerEvaluation,
  type QuizEvaluation,
} from "./evaluator";

export {
  PlannerAgent,
  createPlannerAgent,
  type PlannerInput,
  type PlannerOutput,
} from "./planner";

// Orchestrator
export {
  Orchestrator,
  createOrchestrator,
  processStudyMaterial,
  type WorkflowConfig,
  type WorkflowResult,
} from "./orchestrator";
