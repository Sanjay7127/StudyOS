/**
 * Base Agent Class
 * All agents must extend this class and implement required methods
 */

import { v4 as uuidv4 } from "uuid";
import { createProvider, type IAIProvider } from "../providers";
import type {
  AgentType,
  AgentMetadata,
  AgentContext,
  AgentInput,
  AgentOutput,
  AgentError,
  AgentLogEntry,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
  AIProviderConfig,
} from "../types";

export interface AgentConfig {
  maxRetries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
  providerConfig?: Partial<AIProviderConfig>;
}

export abstract class BaseAgent<TInput = unknown, TOutput = unknown> {
  abstract readonly metadata: AgentMetadata;

  protected provider: IAIProvider;
  protected config: AgentConfig;
  protected logs: AgentLogEntry[] = [];

  constructor(config?: AgentConfig) {
    this.config = {
      maxRetries: config?.maxRetries ?? 3,
      retryDelayMs: config?.retryDelayMs ?? 1000,
      timeoutMs: config?.timeoutMs ?? 120000,
      providerConfig: config?.providerConfig,
    };
    this.provider = createProvider(config?.providerConfig);
  }

  /**
   * Execute the agent's main task
   * Must be implemented by each agent
   */
  abstract execute(input: AgentInput<TInput>): Promise<AgentOutput<TOutput>>;

  /**
   * Validate input data before execution
   * Must be implemented by each agent
   */
  abstract validateInput(input: TInput): { valid: boolean; errors?: string[] };

  /**
   * Validate output data after execution
   * Must be implemented by each agent
   */
  abstract validateOutput(output: TOutput): { valid: boolean; errors?: string[] };

  /**
   * Execute with streaming (optional, for agents that support it)
   */
  async *executeStream(
    input: AgentInput<TInput>
  ): AsyncGenerator<AIStreamChunk, AgentOutput<TOutput>, unknown> {
    // Default implementation: just execute normally and yield final result
    const result = await this.execute(input);
    yield { content: JSON.stringify(result.data), done: true };
    return result;
  }

  /**
   * Retry execution on failure
   */
  async retry(
    input: AgentInput<TInput>,
    maxRetries?: number
  ): Promise<AgentOutput<TOutput>> {
    const retries = maxRetries ?? this.config.maxRetries ?? 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        this.log("info", `Attempt ${attempt + 1}/${retries}`, { attempt });
        return await this.execute(input);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.log("warn", `Attempt ${attempt + 1} failed: ${lastError.message}`, {
          attempt,
          error: lastError.message,
        });

        if (attempt < retries - 1) {
          const delay = this.config.retryDelayMs! * Math.pow(2, attempt);
          await this.sleep(delay);
        }
      }
    }

    this.log("error", `All ${retries} attempts failed`, {
      error: lastError?.message,
    });
    throw lastError;
  }

  /**
   * Log a message
   */
  log(
    level: AgentLogEntry["level"],
    message: string,
    data?: Record<string, unknown>
  ): void {
    const entry: AgentLogEntry = {
      timestamp: new Date(),
      level,
      message,
      data,
    };
    this.logs.push(entry);

    // Console output in development
    if (process.env.NODE_ENV === "development") {
      const prefix = `[${this.metadata.type}]`;
      switch (level) {
        case "debug":
          console.debug(prefix, message, data || "");
          break;
        case "info":
          console.info(prefix, message, data || "");
          break;
        case "warn":
          console.warn(prefix, message, data || "");
          break;
        case "error":
          console.error(prefix, message, data || "");
          break;
      }
    }
  }

  /**
   * Get all logs
   */
  getLogs(): AgentLogEntry[] {
    return [...this.logs];
  }

  /**
   * Clear logs
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * Create a standardized error
   */
  protected createError(
    code: string,
    message: string,
    retryable = true,
    details?: Record<string, unknown>
  ): AgentError {
    return {
      code,
      message,
      retryable,
      details,
    };
  }

  /**
   * Generate a unique run ID
   */
  protected generateRunId(): string {
    return uuidv4();
  }

  /**
   * Call the AI provider for completion
   */
  protected async complete(
    options: AICompletionOptions
  ): Promise<AICompletionResult> {
    return this.provider.complete(options);
  }

  /**
   * Call the AI provider for streaming completion
   */
  protected stream(
    options: AICompletionOptions
  ): AsyncGenerator<AIStreamChunk, AICompletionResult, unknown> {
    return this.provider.stream(options);
  }

  /**
   * Parse JSON from AI response, handling common issues
   */
  protected parseJSON<T>(content: string): T {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : content.trim();

    try {
      return JSON.parse(jsonStr) as T;
    } catch (error) {
      this.log("error", "Failed to parse JSON response", {
        content: jsonStr.substring(0, 200),
        error: error instanceof Error ? error.message : String(error),
      });
      throw new Error("Failed to parse AI response as JSON");
    }
  }

  /**
   * Create the standard output wrapper
   */
  protected createOutput(
    data: TOutput,
    startTime: Date,
    result: AICompletionResult,
    context: AgentContext
  ): AgentOutput<TOutput> {
    const endTime = new Date();
    return {
      data,
      metadata: {
        agentType: this.metadata.type as AgentType,
        runId: context.runId,
        startTime,
        endTime,
        durationMs: endTime.getTime() - startTime.getTime(),
        tokenUsage: result.usage,
        model: result.model,
        provider: result.provider,
      },
    };
  }

  /**
   * Sleep utility
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Change the provider at runtime
   */
  setProvider(config: Partial<AIProviderConfig>): void {
    this.provider = createProvider(config);
    this.log("info", "Provider changed", {
      provider: config.provider,
      model: config.model,
    });
  }
}
