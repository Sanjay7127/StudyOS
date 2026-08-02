/**
 * Document Chunking Tests
 */

import { describe, it, expect } from "vitest";
import { chunkDocument, mergeSmallChunks, estimateTokens } from "../chunking";
import type { ExtractedDocument } from "../types";

describe("estimateTokens", () => {
  it("should estimate tokens for text", () => {
    const text = "Hello world, this is a test.";
    const estimate = estimateTokens(text);

    // ~4 characters per token
    expect(estimate).toBeGreaterThan(5);
    expect(estimate).toBeLessThan(15);
  });

  it("should return 0 for empty text", () => {
    expect(estimateTokens("")).toBe(0);
  });

  it("should handle long text", () => {
    const longText = "word ".repeat(1000);
    const estimate = estimateTokens(longText);

    expect(estimate).toBeGreaterThan(500);
  });
});

describe("chunkDocument", () => {
  const createDocument = (content: string): ExtractedDocument => ({
    content,
    type: "txt",
    metadata: {
      wordCount: content.split(/\s+/).length,
      characterCount: content.length,
      extractedAt: new Date().toISOString(),
    },
  });

  it("should chunk short content into single chunk", () => {
    const doc = createDocument("This is short content.");
    const chunks = chunkDocument(doc);

    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toBe("This is short content.");
    expect(chunks[0].chunkIndex).toBe(0);
  });

  it("should chunk long content into multiple chunks", () => {
    const longContent = "This is a test sentence. ".repeat(200);
    const doc = createDocument(longContent);
    const chunks = chunkDocument(doc, { maxTokens: 100 });

    expect(chunks.length).toBeGreaterThan(1);
  });

  it("should preserve section boundaries when enabled", () => {
    const content = `# Section 1

This is the first section with some content.

# Section 2

This is the second section with different content.`;

    const doc = createDocument(content);
    const chunks = chunkDocument(doc, {
      maxTokens: 500,
      preserveSections: true,
    });

    expect(chunks.length).toBeGreaterThanOrEqual(1);
  });

  it("should generate chunk IDs", () => {
    const doc = createDocument("Test content for chunking.");
    const chunks = chunkDocument(doc);

    expect(chunks[0].id).toBeTruthy();
    expect(chunks[0].id.length).toBeGreaterThan(0);
  });

  it("should include chunk indices", () => {
    const longContent = "Sentence number one. ".repeat(100);
    const doc = createDocument(longContent);
    const chunks = chunkDocument(doc, { maxTokens: 50 });

    chunks.forEach((chunk, i) => {
      expect(chunk.chunkIndex).toBe(i);
    });
  });

  it("should include start and end positions", () => {
    const doc = createDocument("Test content.");
    const chunks = chunkDocument(doc);

    expect(chunks[0].startChar).toBe(0);
    expect(chunks[0].endChar).toBeGreaterThan(0);
  });

  it("should estimate token count for each chunk", () => {
    const doc = createDocument("This is test content for token estimation.");
    const chunks = chunkDocument(doc);

    expect(chunks[0].tokenCount).toBeGreaterThan(0);
  });

  it("should extract section titles", () => {
    const content = `# Important Section

Content under the section.`;

    const doc = createDocument(content);
    const chunks = chunkDocument(doc);

    expect(chunks[0].sectionTitle).toBe("Important Section");
  });

  it("should handle empty content", () => {
    const doc = createDocument("");
    const chunks = chunkDocument(doc);

    expect(chunks.length).toBe(0);
  });

  it("should respect minChunkSize option", () => {
    const doc = createDocument("Hi.");
    const chunks = chunkDocument(doc, { minChunkSize: 100 });

    // Very short content below min size
    expect(chunks.length).toBe(0);
  });

  it("should add overlap between chunks", () => {
    const longContent = "Word ".repeat(500);
    const doc = createDocument(longContent);
    const chunks = chunkDocument(doc, {
      maxTokens: 100,
      overlap: 20,
    });

    if (chunks.length > 1) {
      // Check that second chunk starts before first chunk ends
      const firstEnd = chunks[0].endChar;
      const secondStart = chunks[1].startChar;
      expect(secondStart).toBeLessThan(firstEnd);
    }
  });
});

describe("mergeSmallChunks", () => {
  const createChunk = (
    content: string,
    index: number
  ) => ({
    id: `chunk-${index}`,
    content,
    chunkIndex: index,
    startChar: index * 100,
    endChar: index * 100 + content.length,
    tokenCount: estimateTokens(content),
  });

  it("should merge chunks below minimum size", () => {
    const chunks = [
      createChunk("Small", 0),
      createChunk("chunks", 1),
      createChunk("merged together", 2),
    ];

    const merged = mergeSmallChunks(chunks, 50);

    expect(merged.length).toBeLessThan(chunks.length);
  });

  it("should not merge chunks above minimum size", () => {
    const longContent = "This is a longer chunk with plenty of content. ".repeat(
      10
    );
    const chunks = [createChunk(longContent, 0), createChunk(longContent, 1)];

    const merged = mergeSmallChunks(chunks, 20);

    expect(merged.length).toBe(2);
  });

  it("should handle single chunk", () => {
    const chunks = [createChunk("Single chunk content.", 0)];
    const merged = mergeSmallChunks(chunks, 50);

    expect(merged.length).toBe(1);
    expect(merged[0].content).toBe("Single chunk content.");
  });

  it("should handle empty array", () => {
    const merged = mergeSmallChunks([], 50);
    expect(merged.length).toBe(0);
  });

  it("should preserve section titles when merging", () => {
    const chunks = [
      { ...createChunk("Small", 0), sectionTitle: "Section A" },
      { ...createChunk("chunks", 1), sectionTitle: undefined },
    ];

    const merged = mergeSmallChunks(chunks, 100);

    expect(merged[0].sectionTitle).toBe("Section A");
  });
});
