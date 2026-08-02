/**
 * AI Provider Tests
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getDefaultProvider,
  getDefaultModel,
  isValidProvider,
  DEFAULT_MODELS,
} from "@/agents/shared/providers";
import { TokenCounter } from "@/agents/shared/utils/token-counter";
import { retry, RetryError, isTransientError } from "@/agents/shared/utils/retry";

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
const { createProvider } = await import("@/agents/shared/providers");

describe("Provider Factory", () => {
  beforeEach(() => {
    // Reset environment variables
    vi.unstubAllEnvs();
  });

  describe("isValidProvider", () => {
    it("should return true for valid providers", () => {
      expect(isValidProvider("openai")).toBe(true);
      expect(isValidProvider("anthropic")).toBe(true);
      expect(isValidProvider("gemini")).toBe(true);
      expect(isValidProvider("ollama")).toBe(true);
    });

    it("should return false for invalid providers", () => {
      expect(isValidProvider("invalid")).toBe(false);
      expect(isValidProvider("")).toBe(false);
      expect(isValidProvider("OPENAI")).toBe(false);
    });
  });

  describe("getDefaultModel", () => {
    it("should return correct default models", () => {
      expect(getDefaultModel("openai")).toBe(DEFAULT_MODELS.openai);
      expect(getDefaultModel("anthropic")).toBe(DEFAULT_MODELS.anthropic);
      expect(getDefaultModel("gemini")).toBe(DEFAULT_MODELS.gemini);
      expect(getDefaultModel("ollama")).toBe(DEFAULT_MODELS.ollama);
    });
  });

  describe("getDefaultProvider", () => {
    it("should return openai when OPENAI_API_KEY is set", () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubEnv("ANTHROPIC_API_KEY", "");
      vi.stubEnv("GOOGLE_AI_API_KEY", "");
      vi.stubEnv("AI_PROVIDER", "");
      expect(getDefaultProvider()).toBe("openai");
    });

    it("should return anthropic when only ANTHROPIC_API_KEY is set", () => {
      vi.stubEnv("OPENAI_API_KEY", "");
      vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
      vi.stubEnv("GOOGLE_AI_API_KEY", "");
      vi.stubEnv("AI_PROVIDER", "");
      expect(getDefaultProvider()).toBe("anthropic");
    });

    it("should respect AI_PROVIDER environment variable", () => {
      vi.stubEnv("AI_PROVIDER", "gemini");
      expect(getDefaultProvider()).toBe("gemini");
    });
  });

  describe("createProvider", () => {
    it("should create OpenAI provider", () => {
      const provider = createProvider({ provider: "openai" });
      expect(provider.name).toBe("openai");
      expect(provider.model).toBeTruthy();
    });

    it("should create Anthropic provider", () => {
      const provider = createProvider({ provider: "anthropic" });
      expect(provider.name).toBe("anthropic");
      expect(provider.model).toBeTruthy();
    });

    it("should create Gemini provider", () => {
      const provider = createProvider({ provider: "gemini" });
      expect(provider.name).toBe("gemini");
      expect(provider.model).toBeTruthy();
    });

    it("should create Ollama provider", () => {
      const provider = createProvider({ provider: "ollama" });
      expect(provider.name).toBe("ollama");
      expect(provider.model).toBeTruthy();
    });

    it("should use custom model when specified", () => {
      const provider = createProvider({
        provider: "openai",
        model: "gpt-4-turbo",
      });
      expect(provider.model).toBe("gpt-4-turbo");
    });

    it("should throw for unknown provider", () => {
      expect(() =>
        createProvider({ provider: "unknown" as "openai" })
      ).toThrow();
    });

    it("should include config in provider", () => {
      const provider = createProvider({
        provider: "openai",
        temperature: 0.5,
        maxTokens: 2000,
      });
      const config = provider.getConfig();
      expect(config.temperature).toBe(0.5);
      expect(config.maxTokens).toBe(2000);
    });
  });
});

describe("Token Counter", () => {
  describe("estimate", () => {
    it("should estimate tokens for text", () => {
      const text = "Hello world, this is a test.";
      const estimate = TokenCounter.estimate(text);
      expect(estimate).toBeGreaterThan(0);
      // Roughly 7 tokens for this text
      expect(estimate).toBeLessThan(20);
    });

    it("should return 0 for empty string", () => {
      expect(TokenCounter.estimate("")).toBe(0);
    });

    it("should handle long text", () => {
      const longText = "word ".repeat(1000);
      const estimate = TokenCounter.estimate(longText);
      expect(estimate).toBeGreaterThan(500);
    });
  });

  describe("fitsInContext", () => {
    it("should return true for short text", () => {
      expect(TokenCounter.fitsInContext("Hello world", 100)).toBe(true);
    });

    it("should return false for text exceeding limit", () => {
      const longText = "word ".repeat(1000);
      expect(TokenCounter.fitsInContext(longText, 100)).toBe(false);
    });
  });

  describe("truncateToFit", () => {
    it("should not truncate short text", () => {
      const text = "Hello world";
      expect(TokenCounter.truncateToFit(text, 100)).toBe(text);
    });

    it("should truncate long text", () => {
      const longText = "word ".repeat(1000);
      const truncated = TokenCounter.truncateToFit(longText, 50);
      expect(truncated.length).toBeLessThan(longText.length);
      expect(truncated.endsWith("...")).toBe(true);
    });
  });

  describe("splitIntoChunks", () => {
    it("should split long text into chunks", () => {
      const longText = "This is a sentence. ".repeat(100);
      const chunks = TokenCounter.splitIntoChunks(longText, 100);
      expect(chunks.length).toBeGreaterThan(1);
    });

    it("should not split short text", () => {
      const shortText = "Hello world";
      const chunks = TokenCounter.splitIntoChunks(shortText, 1000);
      expect(chunks.length).toBe(1);
    });
  });
});

describe("Retry Utility", () => {
  describe("retry", () => {
    it("should succeed on first try", async () => {
      let attempts = 0;
      const result = await retry(async () => {
        attempts++;
        return "success";
      });
      expect(result).toBe("success");
      expect(attempts).toBe(1);
    });

    it("should retry on failure", async () => {
      let attempts = 0;
      const result = await retry(
        async () => {
          attempts++;
          if (attempts < 3) throw new Error("Fail");
          return "success";
        },
        { maxRetries: 3, initialDelayMs: 10 }
      );
      expect(result).toBe("success");
      expect(attempts).toBe(3);
    });

    it("should throw RetryError after max retries", async () => {
      let attempts = 0;
      await expect(
        retry(
          async () => {
            attempts++;
            throw new Error("Always fail");
          },
          { maxRetries: 2, initialDelayMs: 10 }
        )
      ).rejects.toThrow(RetryError);
      expect(attempts).toBe(3); // Initial + 2 retries
    });

    it("should call onRetry callback", async () => {
      const onRetry = vi.fn();
      let attempts = 0;

      await retry(
        async () => {
          attempts++;
          if (attempts < 2) throw new Error("Fail");
          return "success";
        },
        { maxRetries: 3, initialDelayMs: 10, onRetry }
      );

      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe("isTransientError", () => {
    it("should identify transient errors", () => {
      expect(isTransientError(new Error("ECONNRESET"))).toBe(true);
      expect(isTransientError(new Error("rate limit exceeded"))).toBe(true);
      expect(isTransientError(new Error("503 Service Unavailable"))).toBe(true);
      expect(isTransientError(new Error("timeout"))).toBe(true);
    });

    it("should not identify non-transient errors", () => {
      expect(isTransientError(new Error("Invalid input"))).toBe(false);
      expect(isTransientError(new Error("Authentication failed"))).toBe(false);
    });
  });
});
