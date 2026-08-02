/**
 * OpenAI Provider Implementation
 */

import OpenAI from "openai";
import { BaseAIProvider } from "./base";
import type {
  AIProvider,
  AIProviderConfig,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
  AIMessage,
} from "../types";

export class OpenAIProvider extends BaseAIProvider {
  readonly name: AIProvider = "openai";
  readonly model: string;

  private client: OpenAI;

  constructor(config: AIProviderConfig) {
    super(config);
    this.model = config.model || "gpt-4o";

    this.client = new OpenAI({
      apiKey: config.apiKey || process.env.OPENAI_API_KEY,
      baseURL: config.baseUrl,
    });
  }

  async complete(options: AICompletionOptions): Promise<AICompletionResult> {
    const { result, latencyMs } = await this.measureLatency(async () => {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: this.formatMessages(options.messages),
        temperature: options.temperature ?? this.config.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
        response_format: options.json ? { type: "json_object" } : undefined,
      });

      return response;
    });

    const choice = result.choices[0];
    const usage = result.usage;

    return {
      content: choice.message.content || "",
      usage: {
        promptTokens: usage?.prompt_tokens || 0,
        completionTokens: usage?.completion_tokens || 0,
        totalTokens: usage?.total_tokens || 0,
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
    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: this.formatMessages(options.messages),
      temperature: options.temperature ?? this.config.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
      stream: true,
      stream_options: { include_usage: true },
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      fullContent += content;

      if (chunk.usage) {
        promptTokens = chunk.usage.prompt_tokens;
        completionTokens = chunk.usage.completion_tokens;
      }

      yield {
        content,
        done: chunk.choices[0]?.finish_reason !== null,
      };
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
      const response = await this.client.models.list();
      return response.data.length > 0;
    } catch {
      return false;
    }
  }

  private formatMessages(
    messages: AIMessage[]
  ): OpenAI.Chat.ChatCompletionMessageParam[] {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }
}
