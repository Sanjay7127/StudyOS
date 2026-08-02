/**
 * Ollama Local Provider Implementation
 */

import { BaseAIProvider } from "./base";
import type {
  AIProvider,
  AIProviderConfig,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
  AIMessage,
} from "../types";

interface OllamaMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OllamaResponse {
  model: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
  total_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
}

interface OllamaStreamChunk {
  model: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
  prompt_eval_count?: number;
  eval_count?: number;
}

export class OllamaProvider extends BaseAIProvider {
  readonly name: AIProvider = "ollama";
  readonly model: string;

  private baseUrl: string;

  constructor(config: AIProviderConfig) {
    super(config);
    this.model = config.model || "llama3.2";
    this.baseUrl = config.baseUrl || process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  }

  async complete(options: AICompletionOptions): Promise<AICompletionResult> {
    const { result, latencyMs } = await this.measureLatency(async () => {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          messages: this.formatMessages(options.messages),
          stream: false,
          options: {
            temperature: options.temperature ?? this.config.temperature ?? 0.7,
            num_predict: options.maxTokens ?? this.config.maxTokens ?? 4096,
          },
          format: options.json ? "json" : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.statusText}`);
      }

      return (await response.json()) as OllamaResponse;
    });

    return {
      content: result.message.content,
      usage: {
        promptTokens: result.prompt_eval_count || 0,
        completionTokens: result.eval_count || 0,
        totalTokens: (result.prompt_eval_count || 0) + (result.eval_count || 0),
      },
      latencyMs,
      model: this.model,
      provider: this.name,
    };
  }

  async *stream(
    options: AICompletionOptions
  ): AsyncGenerator<AIStreamChunk, AICompletionResult, unknown> {
    const startTime = performance.now();

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: this.formatMessages(options.messages),
        stream: true,
        options: {
          temperature: options.temperature ?? this.config.temperature ?? 0.7,
          num_predict: options.maxTokens ?? this.config.maxTokens ?? 4096,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("No response body");
    }

    const decoder = new TextDecoder();
    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n").filter((line) => line.trim());

        for (const line of lines) {
          try {
            const chunk: OllamaStreamChunk = JSON.parse(line);
            const content = chunk.message.content;
            fullContent += content;

            if (chunk.prompt_eval_count) {
              promptTokens = chunk.prompt_eval_count;
            }
            if (chunk.eval_count) {
              completionTokens = chunk.eval_count;
            }

            yield {
              content,
              done: chunk.done,
            };
          } catch {
            // Skip invalid JSON lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    const latencyMs = Math.round(performance.now() - startTime);

    return {
      content: fullContent,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      latencyMs,
      model: this.model,
      provider: this.name,
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  private formatMessages(messages: AIMessage[]): OllamaMessage[] {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }
}
