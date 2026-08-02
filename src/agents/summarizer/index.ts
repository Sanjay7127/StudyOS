/**
 * Summarizer Agent
 * Creates structured summaries from analyzed content
 */

import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type AnalyzedContent,
  type ContentSummary,
  type AICompletionResult,
} from "../shared";

export interface SummarizerInput {
  analyzedContent: AnalyzedContent;
  summaryLength?: "short" | "medium" | "detailed";
  focusAreas?: string[];
}

export type SummarizerOutput = ContentSummary;

const SUMMARIZER_SYSTEM_PROMPT = `You are an expert educational content summarizer. Your task is to create comprehensive, well-structured summaries that help students learn effectively.

Guidelines:
1. Create clear, concise summaries that capture the main ideas
2. Identify and highlight the most important sections
3. Extract key takeaways that students should remember
4. Organize information hierarchically
5. Use simple language while maintaining accuracy
6. Focus on educational value and understanding

Output Format (JSON):
{
  "title": "A descriptive title for the content",
  "shortSummary": "1-2 sentence overview",
  "detailedSummary": "Comprehensive paragraph summary",
  "sections": [
    {
      "heading": "Section title",
      "summary": "Section summary",
      "importance": "high|medium|low"
    }
  ],
  "keyTakeaways": ["Key point 1", "Key point 2", ...]
}`;

export class SummarizerAgent extends BaseAgent<SummarizerInput, SummarizerOutput> {
  readonly metadata: AgentMetadata = {
    name: "Summarizer",
    type: "summarizer",
    version: "1.0.0",
    description:
      "Creates structured summaries from analyzed content, identifying key sections and takeaways",
    inputSchema: {
      analyzedContent: "AnalyzedContent",
      summaryLength: "short | medium | detailed (optional)",
      focusAreas: "string[] (optional)",
    },
    outputSchema: {
      title: "string",
      shortSummary: "string",
      detailedSummary: "string",
      sections: "Section[]",
      keyTakeaways: "string[]",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: SummarizerInput): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!input.analyzedContent) {
      errors.push("Analyzed content is required");
    }

    if (!input.analyzedContent?.cleanedContent) {
      errors.push("Cleaned content is required");
    }

    if (
      input.summaryLength &&
      !["short", "medium", "detailed"].includes(input.summaryLength)
    ) {
      errors.push("Invalid summary length");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: SummarizerOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.title) errors.push("Title is missing");
    if (!output.shortSummary) errors.push("Short summary is missing");
    if (!output.detailedSummary) errors.push("Detailed summary is missing");
    if (!output.sections || output.sections.length === 0) {
      errors.push("No sections generated");
    }
    if (!output.keyTakeaways || output.keyTakeaways.length === 0) {
      errors.push("No key takeaways generated");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<SummarizerInput>
  ): Promise<AgentOutput<SummarizerOutput>> {
    const startTime = new Date();
    this.log("info", "Starting summarization", {
      contentLength: input.data.analyzedContent.cleanedContent.length,
      summaryLength: input.data.summaryLength || "medium",
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    const summaryLength = input.data.summaryLength || "medium";
    const content = input.data.analyzedContent.cleanedContent;

    // Build user prompt
    const userPrompt = this.buildUserPrompt(
      content,
      summaryLength,
      input.data.focusAreas
    );

    // Call AI for summarization
    const result = await this.complete({
      messages: [
        { role: "system", content: SUMMARIZER_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3, // Lower temperature for consistent summaries
      json: true,
    });

    // Parse response
    const summary = this.parseJSON<SummarizerOutput>(result.content);

    // Validate output
    const outputValidation = this.validateOutput(summary);
    if (!outputValidation.valid) {
      this.log("warn", "Output validation failed, attempting to fix", {
        errors: outputValidation.errors,
      });
      // Try to fix common issues
      if (!summary.keyTakeaways) summary.keyTakeaways = [];
      if (!summary.sections) summary.sections = [];
    }

    this.log("info", "Summarization complete", {
      sections: summary.sections.length,
      takeaways: summary.keyTakeaways.length,
    });

    return this.createOutput(summary, startTime, result, input.context);
  }

  private buildUserPrompt(
    content: string,
    summaryLength: "short" | "medium" | "detailed",
    focusAreas?: string[]
  ): string {
    const lengthInstructions = {
      short: "Create a brief summary (100-200 words) focusing only on the most essential points.",
      medium: "Create a balanced summary (300-500 words) covering all important topics.",
      detailed: "Create a comprehensive summary (500-800 words) with thorough coverage of all topics.",
    };

    let prompt = `Please summarize the following content.

${lengthInstructions[summaryLength]}

`;

    if (focusAreas && focusAreas.length > 0) {
      prompt += `Pay special attention to these areas: ${focusAreas.join(", ")}\n\n`;
    }

    prompt += `Content to summarize:
---
${content}
---

Provide your summary in the specified JSON format.`;

    return prompt;
  }

  /**
   * Stream summarization for real-time UI updates
   */
  async *executeStream(
    input: AgentInput<SummarizerInput>
  ): AsyncGenerator<
    { content: string; done: boolean },
    AgentOutput<SummarizerOutput>,
    unknown
  > {
    const startTime = new Date();
    this.log("info", "Starting streaming summarization");

    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    const summaryLength = input.data.summaryLength || "medium";
    const content = input.data.analyzedContent.cleanedContent;
    const userPrompt = this.buildUserPrompt(
      content,
      summaryLength,
      input.data.focusAreas
    );

    let fullContent = "";

    const generator = this.stream({
      messages: [
        { role: "system", content: SUMMARIZER_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      json: true,
    });

    let result;
    for await (const chunk of generator) {
      fullContent += chunk.content;
      yield chunk;
      if (chunk.done) {
        // Get the return value from the generator
        result = await generator.next();
        break;
      }
    }

    // Get final result
    const aiResult: AICompletionResult = (result?.value as AICompletionResult) || {
      content: fullContent,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      model: this.provider.model,
      provider: this.provider.name,
    };

    const summary = this.parseJSON<SummarizerOutput>(fullContent);

    return this.createOutput(summary, startTime, aiResult, input.context);
  }
}

export function createSummarizerAgent(config?: AgentConfig): SummarizerAgent {
  return new SummarizerAgent(config);
}
