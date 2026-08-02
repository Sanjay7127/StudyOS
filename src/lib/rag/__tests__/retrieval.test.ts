/**
 * Retrieval and Citation Tests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  resultsToCitations,
  rerankResults,
  filterByConfidence,
} from "../retrieval";
import type { SearchResult } from "../types";

// Mock Supabase and OpenAI for tests that need them
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    from: vi.fn().mockReturnThis(),
    rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    insert: vi.fn().mockResolvedValue({ error: null }),
  }),
}));

vi.mock("openai", () => ({
  default: class MockOpenAI {
    embeddings = {
      create: vi.fn().mockResolvedValue({
        data: [{ embedding: new Array(1536).fill(0.1) }],
        usage: { total_tokens: 10 },
      }),
    };
  },
}));

describe("resultsToCitations", () => {
  const mockResults: SearchResult[] = [
    {
      chunkId: "chunk-1",
      content:
        "This is a long piece of content that should be truncated when converted to a citation preview.",
      similarity: 0.85,
      chunkIndex: 0,
      sectionTitle: "Introduction",
      pageNumber: 1,
    },
    {
      chunkId: "chunk-2",
      content: "Short content.",
      similarity: 0.72,
      chunkIndex: 1,
      pageNumber: 2,
    },
  ];

  it("should convert search results to citations", () => {
    const citations = resultsToCitations(mockResults);

    expect(citations.length).toBe(2);
    expect(citations[0].chunkId).toBe("chunk-1");
    expect(citations[0].confidence).toBe(0.85);
    expect(citations[0].sectionTitle).toBe("Introduction");
    expect(citations[0].pageNumber).toBe(1);
  });

  it("should truncate long content", () => {
    const citations = resultsToCitations(mockResults, 50);

    expect(citations[0].contentPreview.length).toBeLessThanOrEqual(53); // 50 + "..."
  });

  it("should preserve short content", () => {
    const citations = resultsToCitations(mockResults, 200);

    expect(citations[1].contentPreview).toBe("Short content.");
  });

  it("should handle empty results", () => {
    const citations = resultsToCitations([]);
    expect(citations.length).toBe(0);
  });
});

describe("rerankResults", () => {
  const mockResults: SearchResult[] = [
    {
      chunkId: "chunk-1",
      content: "Python is a programming language.",
      similarity: 0.7,
      chunkIndex: 0,
    },
    {
      chunkId: "chunk-2",
      content: "Machine learning uses Python extensively.",
      similarity: 0.75,
      chunkIndex: 1,
    },
    {
      chunkId: "chunk-3",
      content: "JavaScript is used for web development.",
      similarity: 0.72,
      chunkIndex: 2,
    },
  ];

  it("should boost results containing exact query", () => {
    const reranked = rerankResults(mockResults, "Python programming");

    // Results with Python should be boosted
    const pythonResults = reranked.filter((r) =>
      r.content.toLowerCase().includes("python")
    );
    expect(pythonResults[0].similarity).toBeGreaterThan(0.7);
  });

  it("should boost results with matching keywords", () => {
    const reranked = rerankResults(mockResults, "python");

    // First result should contain "python"
    expect(reranked[0].content.toLowerCase()).toContain("python");
  });

  it("should sort by similarity after boosting", () => {
    const reranked = rerankResults(mockResults, "python");

    for (let i = 1; i < reranked.length; i++) {
      expect(reranked[i - 1].similarity).toBeGreaterThanOrEqual(
        reranked[i].similarity
      );
    }
  });

  it("should boost section title matches", () => {
    const resultsWithTitles: SearchResult[] = [
      {
        chunkId: "chunk-1",
        content: "Some content here",
        similarity: 0.6,
        chunkIndex: 0,
        sectionTitle: "Python Basics",
      },
      {
        chunkId: "chunk-2",
        content: "Python is mentioned here",
        similarity: 0.65,
        chunkIndex: 1,
      },
    ];

    const reranked = rerankResults(resultsWithTitles, "python basics");

    // Result with matching section title should be boosted
    expect(reranked[0].sectionTitle).toBe("Python Basics");
  });

  it("should not exceed similarity of 1", () => {
    const highSimilarity: SearchResult[] = [
      {
        chunkId: "chunk-1",
        content: "python python python",
        similarity: 0.99,
        chunkIndex: 0,
      },
    ];

    const reranked = rerankResults(highSimilarity, "python");

    expect(reranked[0].similarity).toBeLessThanOrEqual(1);
  });
});

describe("filterByConfidence", () => {
  const mockResults: SearchResult[] = [
    { chunkId: "1", content: "High confidence", similarity: 0.9, chunkIndex: 0 },
    { chunkId: "2", content: "Medium confidence", similarity: 0.6, chunkIndex: 1 },
    { chunkId: "3", content: "Low confidence", similarity: 0.3, chunkIndex: 2 },
    { chunkId: "4", content: "Threshold exact", similarity: 0.5, chunkIndex: 3 },
  ];

  it("should filter results below threshold", () => {
    const filtered = filterByConfidence(mockResults, 0.5);

    expect(filtered.length).toBe(3);
    expect(filtered.every((r) => r.similarity >= 0.5)).toBe(true);
  });

  it("should include results at exact threshold", () => {
    const filtered = filterByConfidence(mockResults, 0.5);

    expect(filtered.some((r) => r.similarity === 0.5)).toBe(true);
  });

  it("should return empty array if all below threshold", () => {
    const filtered = filterByConfidence(mockResults, 0.95);

    expect(filtered.length).toBe(0);
  });

  it("should return all results if threshold is 0", () => {
    const filtered = filterByConfidence(mockResults, 0);

    expect(filtered.length).toBe(mockResults.length);
  });

  it("should preserve result order", () => {
    const filtered = filterByConfidence(mockResults, 0.5);

    // Should maintain original order (not sorted by similarity)
    expect(filtered[0].chunkId).toBe("1");
    expect(filtered[1].chunkId).toBe("2");
  });
});
