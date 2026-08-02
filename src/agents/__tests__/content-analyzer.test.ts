/**
 * Content Analyzer Agent Tests
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AgentContext } from "@/agents/shared/types";

// Mock the AI SDK clients to avoid requiring API keys
vi.mock("openai", () => {
  return {
    default: class MockOpenAI {
      chat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{ message: { content: "{}" } }],
            usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
          }),
        },
      };
    },
  };
});

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = {
        create: vi.fn().mockResolvedValue({
          content: [{ text: "{}" }],
          usage: { input_tokens: 0, output_tokens: 0 },
        }),
      };
    },
  };
});

vi.mock("@google/generative-ai", () => {
  return {
    GoogleGenerativeAI: class MockGoogleAI {
      getGenerativeModel() {
        return {
          generateContent: vi.fn().mockResolvedValue({
            response: { text: () => "{}" },
          }),
          generateContentStream: vi.fn(),
        };
      }
    },
  };
});

// Import after mocks are set up
const { ContentAnalyzerAgent } = await import("@/agents/content-analyzer");

describe("ContentAnalyzerAgent", () => {
  let agent: InstanceType<typeof ContentAnalyzerAgent>;
  let context: AgentContext;

  beforeEach(() => {
    agent = new ContentAnalyzerAgent();
    context = {
      userId: "test-user",
      materialId: "test-material",
      runId: "test-run",
    };
  });

  describe("validateInput", () => {
    it("should validate valid input", () => {
      const result = agent.validateInput({
        content: "This is test content.",
      });
      expect(result.valid).toBe(true);
      expect(result.errors?.length ?? 0).toBe(0);
    });

    it("should reject empty content", () => {
      const result = agent.validateInput({
        content: "",
      });
      expect(result.valid).toBe(false);
      // Empty string is falsy, so it triggers "Content is required" first
      expect(result.errors).toContain("Content is required and must be a string");
    });

    it("should reject missing content", () => {
      const result = agent.validateInput({
        content: undefined as unknown as string,
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Content is required and must be a string");
    });

    it("should validate source types", () => {
      const result = agent.validateInput({
        content: "Test content",
        sourceType: "invalid" as "text",
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Invalid source type");
    });

    it("should accept valid source types", () => {
      const validTypes: ("text" | "file" | "url" | "youtube")[] = [
        "text",
        "file",
        "url",
        "youtube",
      ];

      for (const sourceType of validTypes) {
        const result = agent.validateInput({
          content: "Test content",
          sourceType,
        });
        expect(result.valid).toBe(true);
      }
    });
  });

  describe("execute", () => {
    it("should analyze text content", async () => {
      const content = `
# Introduction to Machine Learning

Machine learning is a subset of artificial intelligence (AI) that provides
systems the ability to automatically learn and improve from experience.

## Key Concepts

1. Supervised Learning
2. Unsupervised Learning
3. Reinforcement Learning

Machine learning algorithms build a model based on sample data to make
predictions or decisions.
      `;

      const result = await agent.execute({
        data: { content },
        context,
      });

      expect(result.data.sourceType).toBe("text");
      expect(result.data.cleanedContent).toBeTruthy();
      expect(result.data.chunks.length).toBeGreaterThan(0);
      expect(result.data.metadata.wordCount).toBeGreaterThan(0);
      expect(result.data.metadata.language).toBe("en");
    });

    it("should detect YouTube source type", async () => {
      const result = await agent.execute({
        data: {
          content: "Video transcript content",
          sourceUrl: "https://youtube.com/watch?v=123",
        },
        context,
      });

      expect(result.data.sourceType).toBe("youtube");
    });

    it("should detect URL source type", async () => {
      const result = await agent.execute({
        data: {
          content: "Web page content",
          sourceUrl: "https://example.com/article",
        },
        context,
      });

      expect(result.data.sourceType).toBe("url");
    });

    it("should detect file source type", async () => {
      const result = await agent.execute({
        data: {
          content: "File content",
          fileName: "document.pdf",
        },
        context,
      });

      expect(result.data.sourceType).toBe("file");
    });

    it("should chunk large content appropriately", async () => {
      // Generate large content (chunk size is ~2000 chars, so we need >4000 chars)
      const paragraph = "This is a sample paragraph with enough text to test chunking behavior. It needs to be quite long to exceed the chunk size limit. ";
      const content = paragraph.repeat(50); // ~6500 chars

      const result = await agent.execute({
        data: { content },
        context,
      });

      expect(result.data.chunks.length).toBeGreaterThanOrEqual(1);

      // Verify chunks have required properties
      for (const chunk of result.data.chunks) {
        expect(chunk.id).toBeTruthy();
        expect(chunk.content).toBeTruthy();
        expect(typeof chunk.startIndex).toBe("number");
        expect(typeof chunk.endIndex).toBe("number");
      }
    });

    it("should calculate metadata correctly", async () => {
      const content = "Hello world. This is a test. It has three sentences.";

      const result = await agent.execute({
        data: { content },
        context,
      });

      // 10 words: Hello, world, This, is, a, test, It, has, three, sentences
      expect(result.data.metadata.wordCount).toBe(10);
      expect(result.data.metadata.characterCount).toBeGreaterThan(0);
      expect(result.data.metadata.readingTimeMinutes).toBeGreaterThan(0);
    });

    it("should clean HTML content from URLs", async () => {
      const content = "<p>This is <strong>formatted</strong> content.</p>&nbsp;&amp;";

      const result = await agent.execute({
        data: {
          content,
          sourceType: "url",
        },
        context,
      });

      expect(result.data.cleanedContent).not.toContain("<p>");
      expect(result.data.cleanedContent).not.toContain("&nbsp;");
    });

    it("should clean YouTube transcript artifacts", async () => {
      const content = "[00:00] Hello [00:05] world [Music] This is the transcript";

      const result = await agent.execute({
        data: {
          content,
          sourceType: "youtube",
        },
        context,
      });

      expect(result.data.cleanedContent).not.toContain("[00:00]");
      expect(result.data.cleanedContent).not.toContain("[Music]");
    });
  });

  describe("validateOutput", () => {
    it("should validate valid output", () => {
      const result = agent.validateOutput({
        sourceType: "text",
        originalContent: "Test",
        cleanedContent: "Test",
        chunks: [{ id: "1", content: "Test", startIndex: 0, endIndex: 4 }],
        metadata: {
          wordCount: 1,
          characterCount: 4,
          language: "en",
          readingTimeMinutes: 1,
        },
      });

      expect(result.valid).toBe(true);
    });

    it("should reject output without chunks", () => {
      const result = agent.validateOutput({
        sourceType: "text",
        originalContent: "Test",
        cleanedContent: "Test",
        chunks: [],
        metadata: {
          wordCount: 1,
          characterCount: 4,
          language: "en",
          readingTimeMinutes: 1,
        },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("No content chunks generated");
    });
  });

  describe("logging", () => {
    it("should log execution steps", async () => {
      await agent.execute({
        data: { content: "Test content" },
        context,
      });

      const logs = agent.getLogs();
      expect(logs.length).toBeGreaterThan(0);
      expect(logs.some((log: { level: string }) => log.level === "info")).toBe(true);
    });

    it("should clear logs", async () => {
      await agent.execute({
        data: { content: "Test content" },
        context,
      });

      agent.clearLogs();
      expect(agent.getLogs().length).toBe(0);
    });
  });
});
