/**
 * Base AI Provider Interface
 * All AI providers must implement this interface
 */

import type {
  AIProvider,
  AIProviderConfig,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
} from "../types";

export interface IAIProvider {
  readonly name: AIProvider;
  readonly model: string;

  /**
   * Generate a completion (non-streaming)
   */
  complete(options: AICompletionOptions): Promise<AICompletionResult>;

  /**
   * Generate a streaming completion
   */
  stream(
    options: AICompletionOptions
  ): AsyncGenerator<AIStreamChunk, AICompletionResult, unknown>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): Promise<boolean>;

  /**
   * Get the provider configuration
   */
  getConfig(): AIProviderConfig;
}

/**
 * Abstract base class for AI providers
 */
export abstract class BaseAIProvider implements IAIProvider {
  abstract readonly name: AIProvider;
  abstract readonly model: string;

  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  abstract complete(options: AICompletionOptions): Promise<AICompletionResult>;

  abstract stream(
    options: AICompletionOptions
  ): AsyncGenerator<AIStreamChunk, AICompletionResult, unknown>;

  abstract isAvailable(): Promise<boolean>;

  getConfig(): AIProviderConfig {
    return this.config;
  }

  protected measureLatency<T>(
    fn: () => Promise<T>
  ): Promise<{ result: T; latencyMs: number }> {
    const start = performance.now();
    return fn().then((result) => ({
      result,
      latencyMs: Math.round(performance.now() - start),
    }));
  }
}
