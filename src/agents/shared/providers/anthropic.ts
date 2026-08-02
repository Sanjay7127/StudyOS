/**
 * Anthropic Claude Provider Implementation
 */

import Anthropic from "@anthropic-ai/sdk";
import { BaseAIProvider } from "./base";
import type {
  AIProvider,
  AIProviderConfig,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
  AIMessage,
} from "../types";

export class AnthropicProvider extends BaseAIProvider {
  readonly name: AIProvider = "anthropic";
  readonly model: string;

  private client: Anthropic;

  constructor(config: AIProviderConfig) {
    super(config);
    this.model = config.model || "claude-sonnet-4-20250514";

    this.client = new Anthropic({
      apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY,
      baseURL: config.baseUrl,
    });
  }

  async complete(options: AICompletionOptions): Promise<AICompletionResult> {
    const { systemMessage, userMessages } = this.formatMessages(options.messages);

    const { result, latencyMs } = await this.measureLatency(async () => {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
        temperature: options.temperature ?? this.config.temperature ?? 0.7,
        system: systemMessage,
        messages: userMessages,
      });

      return response;
    });

    const content =
      result.content[0].type === "text" ? result.content[0].text : "";

    return {
      content,
      usage: {
        promptTokens: result.usage.input_tokens,
        completionTokens: result.usage.output_tokens,
        totalTokens: result.usage.input_tokens + result.usage.output_tokens,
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
    const { systemMessage, userMessages } = this.formatMessages(options.messages);

    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
      temperature: options.temperature ?? this.config.temperature ?? 0.7,
      system: systemMessage,
      messages: userMessages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        const content = event.delta.text;
        fullContent += content;

        yield {
          content,
          done: false,
        };
      }

      if (event.type === "message_delta" && event.usage) {
        completionTokens = event.usage.output_tokens;
      }

      if (event.type === "message_start" && event.message.usage) {
        promptTokens = event.message.usage.input_tokens;
      }
    }

    yield { content: "", done: true };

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
      // Simple check - try to create a minimal message
      await this.client.messages.create({
        model: this.model,
        max_tokens: 1,
        messages: [{ role: "user", content: "hi" }],
      });
      return true;
    } catch {
      return false;
    }
  }

  private formatMessages(messages: AIMessage[]): {
    systemMessage: string;
    userMessages: Anthropic.MessageParam[];
  } {
    const systemMessages = messages.filter((m) => m.role === "system");
    const nonSystemMessages = messages.filter((m) => m.role !== "system");

    const systemMessage = systemMessages.map((m) => m.content).join("\n\n");

    const userMessages: Anthropic.MessageParam[] = nonSystemMessages.map((msg) => ({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    }));

    return { systemMessage, userMessages };
  }
}
