/**
 * Orchestrator Agent
 * Coordinates the multi-agent workflow for processing study materials
 */

import { v4 as uuidv4 } from "uuid";
import type {
  AgentType,
  AgentStatus,
  AgentContext,
  WorkflowState,
  WorkflowProgress,
  WorkflowStep,
  AnalyzedContent,
  ContentSummary,
  ExtractedKnowledge,
  GeneratedQuiz,
  FlashcardDeck,
  StudyPlan,
  TutorContext,
  AIProvider,
} from "../shared";
import { createProvider, type AgentConfig } from "../shared";

import {
  ContentAnalyzerAgent,
  type ContentAnalyzerInput,
} from "../content-analyzer";
import { SummarizerAgent, type SummarizerInput } from "../summarizer";
import {
  KnowledgeExtractorAgent,
  type KnowledgeExtractorInput,
} from "../knowledge-extractor";
import {
  QuizGeneratorAgent,
  type QuizGeneratorInput,
} from "../quiz-generator";
import {
  FlashcardGeneratorAgent,
  type FlashcardGeneratorInput,
} from "../flashcard-generator";
import { TutorAgent } from "../tutor";
import { PlannerAgent, type PlannerInput } from "../planner";

export interface WorkflowConfig {
  userId: string;
  materialId: string;
  steps?: AgentType[];
  quizConfig?: QuizGeneratorInput["config"];
  flashcardConfig?: FlashcardGeneratorInput["config"];
  plannerConfig?: PlannerInput["userPreferences"];
  providerConfig?: {
    provider?: AIProvider;
    model?: string;
  };
  onProgress?: (progress: WorkflowProgress) => void;
  onStepComplete?: (step: AgentType, result: unknown) => void;
  onError?: (step: AgentType, error: Error) => void;
}

export interface WorkflowResult {
  workflowId: string;
  status: AgentStatus;
  analyzedContent?: AnalyzedContent;
  summary?: ContentSummary;
  knowledge?: ExtractedKnowledge;
  quiz?: GeneratedQuiz;
  flashcards?: FlashcardDeck;
  studyPlan?: StudyPlan;
  tutorContext?: TutorContext;
  totalDurationMs: number;
  totalTokens: number;
  errors: Array<{ step: AgentType; error: string }>;
}

const DEFAULT_WORKFLOW_STEPS: AgentType[] = [
  "content_analyzer",
  "summarizer",
  "knowledge_extractor",
  "quiz_generator",
  "flashcard_generator",
  "planner",
];

export class Orchestrator {
  private config: WorkflowConfig;
  private state: WorkflowState;
  private agentConfig: AgentConfig;

  // Agent instances
  private contentAnalyzer: ContentAnalyzerAgent;
  private summarizer: SummarizerAgent;
  private knowledgeExtractor: KnowledgeExtractorAgent;
  private quizGenerator: QuizGeneratorAgent;
  private flashcardGenerator: FlashcardGeneratorAgent;
  private planner: PlannerAgent;

  constructor(config: WorkflowConfig) {
    this.config = config;

    // Initialize agent config
    this.agentConfig = {
      providerConfig: config.providerConfig
        ? {
            provider: config.providerConfig.provider,
            model: config.providerConfig.model,
          }
        : undefined,
    };

    // Initialize workflow state
    const steps = config.steps || DEFAULT_WORKFLOW_STEPS;
    this.state = {
      id: uuidv4(),
      userId: config.userId,
      materialId: config.materialId,
      status: "pending",
      currentStep: 0,
      steps: steps.map((agentType) => ({
        agentType,
        status: "pending",
      })),
      startTime: new Date(),
    };

    // Initialize agents
    this.contentAnalyzer = new ContentAnalyzerAgent(this.agentConfig);
    this.summarizer = new SummarizerAgent(this.agentConfig);
    this.knowledgeExtractor = new KnowledgeExtractorAgent(this.agentConfig);
    this.quizGenerator = new QuizGeneratorAgent(this.agentConfig);
    this.flashcardGenerator = new FlashcardGeneratorAgent(this.agentConfig);
    this.planner = new PlannerAgent(this.agentConfig);
  }

  /**
   * Get current workflow progress
   */
  getProgress(): WorkflowProgress {
    const completedSteps = this.state.steps
      .filter((s) => s.status === "completed")
      .map((s) => s.agentType);

    const pendingSteps = this.state.steps
      .filter((s) => s.status === "pending")
      .map((s) => s.agentType);

    const currentStep = this.state.steps.find((s) => s.status === "running");

    const progress = Math.round(
      (completedSteps.length / this.state.steps.length) * 100
    );

    return {
      workflowId: this.state.id,
      currentAgent: currentStep?.agentType || null,
      completedSteps,
      pendingSteps,
      progress,
      status: this.state.status,
      error: this.state.error,
    };
  }

  /**
   * Execute the complete workflow
   */
  async execute(content: string, sourceType?: "text" | "file" | "url" | "youtube"): Promise<WorkflowResult> {
    const startTime = Date.now();
    let totalTokens = 0;
    const errors: Array<{ step: AgentType; error: string }> = [];

    const result: WorkflowResult = {
      workflowId: this.state.id,
      status: "running",
      totalDurationMs: 0,
      totalTokens: 0,
      errors: [],
    };

    this.state.status = "running";
    this.emitProgress();

    const context: AgentContext = {
      userId: this.config.userId,
      materialId: this.config.materialId,
      runId: this.state.id,
    };

    try {
      // Step 1: Content Analyzer
      if (this.shouldRunStep("content_analyzer")) {
        this.startStep("content_analyzer");
        try {
          const analyzerResult = await this.contentAnalyzer.execute({
            data: { content, sourceType },
            context,
          });
          result.analyzedContent = analyzerResult.data;
          totalTokens += analyzerResult.metadata.tokenUsage.totalTokens;
          this.completeStep("content_analyzer", analyzerResult.data);
        } catch (error) {
          this.failStep("content_analyzer", error as Error);
          errors.push({
            step: "content_analyzer",
            error: (error as Error).message,
          });
          throw error;
        }
      }

      // Step 2: Summarizer
      if (this.shouldRunStep("summarizer") && result.analyzedContent) {
        this.startStep("summarizer");
        try {
          const summarizerResult = await this.summarizer.execute({
            data: { analyzedContent: result.analyzedContent },
            context,
          });
          result.summary = summarizerResult.data;
          totalTokens += summarizerResult.metadata.tokenUsage.totalTokens;
          this.completeStep("summarizer", summarizerResult.data);
        } catch (error) {
          this.failStep("summarizer", error as Error);
          errors.push({ step: "summarizer", error: (error as Error).message });
          // Continue without summary
        }
      }

      // Step 3: Knowledge Extractor
      if (this.shouldRunStep("knowledge_extractor") && result.analyzedContent) {
        this.startStep("knowledge_extractor");
        try {
          const extractorResult = await this.knowledgeExtractor.execute({
            data: {
              analyzedContent: result.analyzedContent,
              summary: result.summary,
            },
            context,
          });
          result.knowledge = extractorResult.data;
          totalTokens += extractorResult.metadata.tokenUsage.totalTokens;
          this.completeStep("knowledge_extractor", extractorResult.data);
        } catch (error) {
          this.failStep("knowledge_extractor", error as Error);
          errors.push({
            step: "knowledge_extractor",
            error: (error as Error).message,
          });
          // Continue without knowledge
        }
      }

      // Step 4: Quiz Generator
      if (
        this.shouldRunStep("quiz_generator") &&
        result.analyzedContent &&
        result.summary &&
        result.knowledge
      ) {
        this.startStep("quiz_generator");
        try {
          const quizResult = await this.quizGenerator.execute({
            data: {
              analyzedContent: result.analyzedContent,
              summary: result.summary,
              knowledge: result.knowledge,
              config: this.config.quizConfig || {},
            },
            context,
          });
          result.quiz = quizResult.data;
          totalTokens += quizResult.metadata.tokenUsage.totalTokens;
          this.completeStep("quiz_generator", quizResult.data);
        } catch (error) {
          this.failStep("quiz_generator", error as Error);
          errors.push({
            step: "quiz_generator",
            error: (error as Error).message,
          });
        }
      }

      // Step 5: Flashcard Generator
      if (
        this.shouldRunStep("flashcard_generator") &&
        result.summary &&
        result.knowledge
      ) {
        this.startStep("flashcard_generator");
        try {
          const flashcardResult = await this.flashcardGenerator.execute({
            data: {
              knowledge: result.knowledge,
              summary: result.summary,
              config: this.config.flashcardConfig,
            },
            context,
          });
          result.flashcards = flashcardResult.data;
          totalTokens += flashcardResult.metadata.tokenUsage.totalTokens;
          this.completeStep("flashcard_generator", flashcardResult.data);
        } catch (error) {
          this.failStep("flashcard_generator", error as Error);
          errors.push({
            step: "flashcard_generator",
            error: (error as Error).message,
          });
        }
      }

      // Step 6: Planner
      if (this.shouldRunStep("planner") && result.summary && result.knowledge) {
        this.startStep("planner");
        try {
          const planResult = await this.planner.execute({
            data: {
              summary: result.summary,
              knowledge: result.knowledge,
              userPreferences: this.config.plannerConfig,
            },
            context,
          });
          result.studyPlan = planResult.data;
          totalTokens += planResult.metadata.tokenUsage.totalTokens;
          this.completeStep("planner", planResult.data);
        } catch (error) {
          this.failStep("planner", error as Error);
          errors.push({ step: "planner", error: (error as Error).message });
        }
      }

      // Create tutor context
      if (result.analyzedContent && result.summary && result.knowledge) {
        result.tutorContext = TutorAgent.createContext(
          result.analyzedContent,
          result.summary,
          result.knowledge
        );
      }

      // Mark workflow as completed
      this.state.status = "completed";
      this.state.endTime = new Date();
      result.status = "completed";
    } catch (error) {
      this.state.status = "failed";
      this.state.endTime = new Date();
      this.state.error = {
        code: "WORKFLOW_FAILED",
        message: (error as Error).message,
        retryable: true,
      };
      result.status = "failed";
    }

    result.totalDurationMs = Date.now() - startTime;
    result.totalTokens = totalTokens;
    result.errors = errors;

    this.emitProgress();

    return result;
  }

  /**
   * Execute workflow with streaming progress
   */
  async *executeStream(
    content: string,
    sourceType?: "text" | "file" | "url" | "youtube"
  ): AsyncGenerator<WorkflowProgress, WorkflowResult, unknown> {
    // Yield initial progress
    yield this.getProgress();

    // Execute workflow
    const resultPromise = this.execute(content, sourceType);

    // Poll for progress updates
    while (this.state.status === "running") {
      await this.sleep(100);
      yield this.getProgress();
    }

    // Get final result
    const result = await resultPromise;

    // Yield final progress
    yield this.getProgress();

    return result;
  }

  /**
   * Cancel the workflow
   */
  cancel(): void {
    if (this.state.status === "running") {
      this.state.status = "cancelled";
      this.state.endTime = new Date();
      this.emitProgress();
    }
  }

  /**
   * Get workflow state
   */
  getState(): WorkflowState {
    return { ...this.state };
  }

  private shouldRunStep(agentType: AgentType): boolean {
    return this.state.steps.some((s) => s.agentType === agentType);
  }

  private startStep(agentType: AgentType): void {
    const step = this.state.steps.find((s) => s.agentType === agentType);
    if (step) {
      step.status = "running";
      step.startTime = new Date();
      this.state.currentStep = this.state.steps.indexOf(step);
    }
    this.emitProgress();
  }

  private completeStep(agentType: AgentType, output: unknown): void {
    const step = this.state.steps.find((s) => s.agentType === agentType);
    if (step) {
      step.status = "completed";
      step.endTime = new Date();
      step.output = output;
    }
    this.config.onStepComplete?.(agentType, output);
    this.emitProgress();
  }

  private failStep(agentType: AgentType, error: Error): void {
    const step = this.state.steps.find((s) => s.agentType === agentType);
    if (step) {
      step.status = "failed";
      step.endTime = new Date();
      step.error = {
        code: "STEP_FAILED",
        message: error.message,
        retryable: true,
      };
    }
    this.config.onError?.(agentType, error);
    this.emitProgress();
  }

  private emitProgress(): void {
    this.config.onProgress?.(this.getProgress());
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * Create an orchestrator for processing study materials
 */
export function createOrchestrator(config: WorkflowConfig): Orchestrator {
  return new Orchestrator(config);
}

/**
 * Execute a quick workflow with default settings
 */
export async function processStudyMaterial(
  content: string,
  userId: string,
  materialId: string,
  options?: Partial<WorkflowConfig>
): Promise<WorkflowResult> {
  const orchestrator = new Orchestrator({
    userId,
    materialId,
    ...options,
  });

  return orchestrator.execute(content);
}
