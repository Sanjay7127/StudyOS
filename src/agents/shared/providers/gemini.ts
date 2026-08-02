/**
 * Google Gemini Provider Implementation
 */

import { GoogleGenerativeAI, GenerativeModel, Content } from "@google/generative-ai";
import { BaseAIProvider } from "./base";
import type {
  AIProvider,
  AIProviderConfig,
  AICompletionOptions,
  AICompletionResult,
  AIStreamChunk,
  AIMessage,
} from "../types";

export class GeminiProvider extends BaseAIProvider {
  readonly name: AIProvider = "gemini";
  readonly model: string;

  private client: GoogleGenerativeAI;
  private generativeModel: GenerativeModel;

  constructor(config: AIProviderConfig) {
    super(config);
    this.model = config.model || "gemini-1.5-pro";

    const apiKey = config.apiKey || process.env.GOOGLE_AI_API_KEY || "";
    this.client = new GoogleGenerativeAI(apiKey);
    this.generativeModel = this.client.getGenerativeModel({
      model: this.model,
    });
  }

  async complete(options: AICompletionOptions): Promise<AICompletionResult> {
    const { systemInstruction, contents } = this.formatMessages(options.messages);

    const model = this.client.getGenerativeModel({
      model: this.model,
      systemInstruction,
      generationConfig: {
        temperature: options.temperature ?? this.config.temperature ?? 0.7,
        maxOutputTokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
        responseMimeType: options.json ? "application/json" : "text/plain",
      },
    });

    const { result, latencyMs } = await this.measureLatency(async () => {
      const response = await model.generateContent({
        contents,
      });
      return response;
    });

    const response = result.response;
    const text = response.text();
    const usage = response.usageMetadata;

    return {
      content: text,
      usage: {
        promptTokens: usage?.promptTokenCount || 0,
        completionTokens: usage?.candidatesTokenCount || 0,
        totalTokens: usage?.totalTokenCount || 0,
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
    const { systemInstruction, contents } = this.formatMessages(options.messages);

    const model = this.client.getGenerativeModel({
      model: this.model,
      systemInstruction,
      generationConfig: {
        temperature: options.temperature ?? this.config.temperature ?? 0.7,
        maxOutputTokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
      },
    });

    let fullContent = "";
    let promptTokens = 0;
    let completionTokens = 0;

    const result = await model.generateContentStream({
      contents,
    });

    for await (const chunk of result.stream) {
      const text = chunk.text();
      fullContent += text;

      if (chunk.usageMetadata) {
        promptTokens = chunk.usageMetadata.promptTokenCount || 0;
        completionTokens = chunk.usageMetadata.candidatesTokenCount || 0;
      }

      yield {
        content: text,
        done: false,
      };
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
      const result = await this.generativeModel.generateContent("hi");
      return result.response.text().length > 0;
    } catch {
      return false;
    }
  }

  private formatMessages(messages: AIMessage[]): {
    systemInstruction: string;
    contents: Content[];
  } {
    const systemMessages = messages.filter((m) => m.role === "system");
    const nonSystemMessages = messages.filter((m) => m.role !== "system");

    const systemInstruction = systemMessages.map((m) => m.content).join("\n\n");

    const contents: Content[] = nonSystemMessages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    return { systemInstruction, contents };
  }
}
