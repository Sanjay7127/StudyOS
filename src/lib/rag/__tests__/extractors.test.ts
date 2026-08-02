/**
 * Document Extractor Tests
 */

import { describe, it, expect, vi } from "vitest";
import {
  detectDocumentType,
  TextExtractor,
  URLExtractor,
  YouTubeExtractor,
} from "../extractors";

describe("Document Type Detection", () => {
  it("should detect PDF files", () => {
    expect(detectDocumentType("document.pdf")).toBe("pdf");
    expect(detectDocumentType("DOCUMENT.PDF")).toBe("pdf");
  });

  it("should detect DOCX files", () => {
    expect(detectDocumentType("document.docx")).toBe("docx");
  });

  it("should detect text files", () => {
    expect(detectDocumentType("document.txt")).toBe("txt");
  });

  it("should detect markdown files", () => {
    expect(detectDocumentType("document.md")).toBe("md");
    expect(detectDocumentType("README.markdown")).toBe("md");
  });

  it("should detect YouTube URLs", () => {
    expect(detectDocumentType("https://youtube.com/watch?v=abc123")).toBe(
      "youtube"
    );
    expect(detectDocumentType("https://youtu.be/abc123")).toBe("youtube");
    expect(detectDocumentType("https://www.youtube.com/embed/abc123")).toBe(
      "youtube"
    );
  });

  it("should detect generic URLs", () => {
    expect(detectDocumentType("https://example.com/article")).toBe("url");
    expect(detectDocumentType("http://docs.example.com/page")).toBe("url");
  });

  it("should default to text for unknown types", () => {
    expect(detectDocumentType("unknown")).toBe("txt");
  });
});

describe("TextExtractor", () => {
  const extractor = new TextExtractor();

  it("should extract plain text", async () => {
    const content = "This is plain text content.";
    const result = await extractor.extract(content);

    expect(result.type).toBe("txt");
    expect(result.content).toBe(content);
    expect(result.metadata.wordCount).toBe(5);
  });

  it("should detect markdown content", async () => {
    const content = "# Heading\n\nThis is **bold** text.";
    const result = await extractor.extract(content);

    expect(result.type).toBe("md");
    expect(result.metadata.title).toBe("Heading");
  });

  it("should extract from Buffer", async () => {
    const content = "Buffer content";
    const buffer = Buffer.from(content);
    const result = await extractor.extract(buffer);

    expect(result.content).toBe(content);
  });

  it("should calculate word count correctly", async () => {
    const content = "One two three four five.";
    const result = await extractor.extract(content);

    expect(result.metadata.wordCount).toBe(5);
  });

  it("should clean whitespace", async () => {
    const content = "  Multiple   spaces   here  ";
    const result = await extractor.extract(content);

    expect(result.content).toBe("Multiple spaces here");
  });
});

describe("URLExtractor", () => {
  const extractor = new URLExtractor();

  it("should have correct supported types", () => {
    expect(extractor.supportedTypes).toContain("url");
    expect(extractor.mimeTypes).toContain("text/html");
  });

  // Note: Full URL extraction tests require mocking fetch
  it("should throw on invalid response", async () => {
    vi.spyOn(global, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: "Not Found",
    } as Response);

    await expect(extractor.extract("https://example.com")).rejects.toThrow(
      "Failed to fetch URL"
    );

    vi.restoreAllMocks();
  });
});

describe("YouTubeExtractor", () => {
  const extractor = new YouTubeExtractor();

  it("should have correct supported types", () => {
    expect(extractor.supportedTypes).toContain("youtube");
  });

  it("should throw on invalid YouTube URL", async () => {
    await expect(extractor.extract("https://example.com")).rejects.toThrow(
      "Invalid YouTube URL"
    );
  });
});
