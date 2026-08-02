/**
 * Content Analyzer Agent
 * Analyzes uploaded content, detects source type, cleans text, and chunks content
 */

import { v4 as uuidv4 } from "uuid";
import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type SourceType,
  type ContentChunk,
  type AnalyzedContent,
} from "../shared";

export interface ContentAnalyzerInput {
  content: string;
  sourceType?: SourceType;
  sourceUrl?: string;
  fileName?: string;
}

export type ContentAnalyzerOutput = AnalyzedContent;

export class ContentAnalyzerAgent extends BaseAgent<
  ContentAnalyzerInput,
  ContentAnalyzerOutput
> {
  readonly metadata: AgentMetadata = {
    name: "Content Analyzer",
    type: "content_analyzer",
    version: "1.0.0",
    description:
      "Analyzes uploaded content, detects source type, cleans text, and chunks content for further processing",
    inputSchema: {
      content: "string",
      sourceType: "text | file | url | youtube (optional)",
      sourceUrl: "string (optional)",
      fileName: "string (optional)",
    },
    outputSchema: {
      sourceType: "text | file | url | youtube",
      originalContent: "string",
      cleanedContent: "string",
      chunks: "ContentChunk[]",
      metadata: "object",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: ContentAnalyzerInput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!input.content || typeof input.content !== "string") {
      errors.push("Content is required and must be a string");
    }

    if (input.content && input.content.trim().length === 0) {
      errors.push("Content cannot be empty");
    }

    if (
      input.sourceType &&
      !["text", "file", "url", "youtube"].includes(input.sourceType)
    ) {
      errors.push("Invalid source type");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: ContentAnalyzerOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.sourceType) {
      errors.push("Source type is missing");
    }

    if (!output.cleanedContent) {
      errors.push("Cleaned content is missing");
    }

    if (!output.chunks || output.chunks.length === 0) {
      errors.push("No content chunks generated");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<ContentAnalyzerInput>
  ): Promise<AgentOutput<ContentAnalyzerOutput>> {
    const startTime = new Date();
    this.log("info", "Starting content analysis", {
      contentLength: input.data.content.length,
      sourceType: input.data.sourceType,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Detect source type if not provided
    const sourceType = input.data.sourceType || this.detectSourceType(input.data);
    this.log("debug", `Detected source type: ${sourceType}`);

    // Clean the content
    const cleanedContent = await this.cleanContent(
      input.data.content,
      sourceType
    );
    this.log("debug", `Cleaned content length: ${cleanedContent.length}`);

    // Chunk the content
    const chunks = this.chunkContent(cleanedContent);
    this.log("debug", `Generated ${chunks.length} chunks`);

    // Calculate metadata
    const metadata = this.calculateMetadata(cleanedContent);

    const outputData: ContentAnalyzerOutput = {
      sourceType,
      originalContent: input.data.content,
      cleanedContent,
      chunks,
      metadata,
    };

    // Validate output
    const outputValidation = this.validateOutput(outputData);
    if (!outputValidation.valid) {
      throw new Error(`Invalid output: ${outputValidation.errors?.join(", ")}`);
    }

    this.log("info", "Content analysis complete", {
      chunks: chunks.length,
      wordCount: metadata.wordCount,
    });

    // Return output without AI call metrics (this agent doesn't use AI)
    return {
      data: outputData,
      metadata: {
        agentType: "content_analyzer",
        runId: input.context.runId,
        startTime,
        endTime: new Date(),
        durationMs: Date.now() - startTime.getTime(),
        tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        model: "none",
        provider: "openai", // Placeholder since no AI was used
      },
    };
  }

  /**
   * Detect the source type based on content and metadata
   */
  private detectSourceType(input: ContentAnalyzerInput): SourceType {
    if (input.sourceUrl) {
      if (
        input.sourceUrl.includes("youtube.com") ||
        input.sourceUrl.includes("youtu.be")
      ) {
        return "youtube";
      }
      return "url";
    }

    if (input.fileName) {
      return "file";
    }

    return "text";
  }

  /**
   * Clean and normalize content based on source type
   */
  private async cleanContent(
    content: string,
    sourceType: SourceType
  ): Promise<string> {
    let cleaned = content;

    // Remove excessive whitespace
    cleaned = cleaned.replace(/\s+/g, " ");

    // Remove special characters that might interfere with processing
    cleaned = cleaned.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

    switch (sourceType) {
      case "url":
        cleaned = this.cleanUrlContent(cleaned);
        break;
      case "youtube":
        cleaned = this.cleanYoutubeContent(cleaned);
        break;
      case "file":
        cleaned = this.cleanFileContent(cleaned);
        break;
      default:
        cleaned = this.cleanTextContent(cleaned);
    }

    // Normalize line breaks
    cleaned = cleaned.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

    // Remove excessive blank lines
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

    return cleaned.trim();
  }

  private cleanUrlContent(content: string): string {
    // Remove common HTML artifacts
    let cleaned = content
      .replace(/<[^>]*>/g, " ") // Remove HTML tags
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"');

    // Remove navigation/menu text patterns
    cleaned = cleaned.replace(
      /^(Home|Menu|Navigation|Search|Login|Sign up|Subscribe)[\s|•·]/gim,
      ""
    );

    return cleaned;
  }

  private cleanYoutubeContent(content: string): string {
    // Clean transcript formatting
    const cleaned = content
      .replace(/\[\d{2}:\d{2}\]/g, "") // Remove timestamps [00:00]
      .replace(/\d{2}:\d{2}:\d{2}/g, "") // Remove timestamps 00:00:00
      .replace(/\[Music\]/gi, "")
      .replace(/\[Applause\]/gi, "")
      .replace(/\[Laughter\]/gi, "");

    return cleaned;
  }

  private cleanFileContent(content: string): string {
    // Clean common file artifacts
    const cleaned = content
      .replace(/Page \d+ of \d+/gi, "")
      .replace(/\f/g, "\n") // Form feed to newline
      .replace(/^\s*\d+\s*$/gm, ""); // Remove standalone page numbers

    return cleaned;
  }

  private cleanTextContent(content: string): string {
    // Basic text cleaning
    return content.trim();
  }

  /**
   * Chunk content into manageable pieces
   */
  private chunkContent(content: string): ContentChunk[] {
    const chunks: ContentChunk[] = [];
    const targetChunkSize = 2000; // Characters per chunk
    const overlap = 200; // Overlap between chunks

    // First, try to split by sections/headings
    const sections = this.splitBySections(content);

    let currentChunk = "";
    let currentStart = 0;

    for (const section of sections) {
      if (
        currentChunk.length + section.length > targetChunkSize &&
        currentChunk.length > 0
      ) {
        // Save current chunk
        chunks.push({
          id: uuidv4(),
          content: currentChunk.trim(),
          startIndex: currentStart,
          endIndex: currentStart + currentChunk.length,
          metadata: this.extractChunkMetadata(currentChunk),
        });

        // Start new chunk with overlap
        const overlapText = currentChunk.slice(-overlap);
        currentStart = currentStart + currentChunk.length - overlap;
        currentChunk = overlapText + section;
      } else {
        currentChunk += section;
      }
    }

    // Add final chunk
    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: uuidv4(),
        content: currentChunk.trim(),
        startIndex: currentStart,
        endIndex: currentStart + currentChunk.length,
        metadata: this.extractChunkMetadata(currentChunk),
      });
    }

    return chunks;
  }

  /**
   * Split content by sections (headings, paragraphs)
   */
  private splitBySections(content: string): string[] {
    // Split by double newlines (paragraphs) or markdown headings
    const sections = content.split(/(?:\n\n|\n(?=#{1,6}\s))/);
    return sections.filter((s) => s.trim().length > 0);
  }

  /**
   * Extract metadata from a chunk
   */
  private extractChunkMetadata(
    chunk: string
  ): ContentChunk["metadata"] {
    const headingMatch = chunk.match(/^#{1,6}\s+(.+)$/m);
    return {
      section: headingMatch ? headingMatch[1] : undefined,
    };
  }

  /**
   * Calculate metadata about the content
   */
  private calculateMetadata(content: string): AnalyzedContent["metadata"] {
    const words = content.split(/\s+/).filter((w) => w.length > 0);
    const wordCount = words.length;
    const characterCount = content.length;

    // Detect language (simple heuristic)
    const language = this.detectLanguage(content);

    // Estimate reading time (average 200 words per minute)
    const readingTimeMinutes = Math.ceil(wordCount / 200);

    return {
      wordCount,
      characterCount,
      language,
      readingTimeMinutes,
    };
  }

  /**
   * Simple language detection
   */
  private detectLanguage(content: string): string {
    // Simple heuristic based on common words
    const sample = content.toLowerCase().slice(0, 1000);

    const englishWords = ["the", "is", "and", "to", "of", "a", "in"];
    const spanishWords = ["el", "la", "de", "que", "y", "en", "un"];
    const frenchWords = ["le", "la", "de", "et", "est", "un", "une"];

    const englishScore = englishWords.filter((w) =>
      sample.includes(` ${w} `)
    ).length;
    const spanishScore = spanishWords.filter((w) =>
      sample.includes(` ${w} `)
    ).length;
    const frenchScore = frenchWords.filter((w) =>
      sample.includes(` ${w} `)
    ).length;

    if (spanishScore > englishScore && spanishScore > frenchScore) {
      return "es";
    }
    if (frenchScore > englishScore && frenchScore > spanishScore) {
      return "fr";
    }
    return "en"; // Default to English
  }
}

export function createContentAnalyzerAgent(
  config?: AgentConfig
): ContentAnalyzerAgent {
  return new ContentAnalyzerAgent(config);
}
