/**
 * Document Chunking Utilities
 * Splits documents into semantically meaningful chunks for embedding
 */

import { v4 as uuidv4 } from "uuid";
import type { DocumentChunk, ChunkingOptions, ExtractedDocument } from "./types";

const DEFAULT_OPTIONS: Required<ChunkingOptions> = {
  maxTokens: 500, // ~2000 characters
  overlap: 50, // ~200 characters overlap
  preserveSections: true,
  minChunkSize: 50, // ~200 characters minimum
};

/**
 * Estimate token count (rough approximation: ~4 chars per token)
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Split document into chunks
 */
export function chunkDocument(
  document: ExtractedDocument,
  options?: ChunkingOptions
): DocumentChunk[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const content = document.content;

  if (!content || content.trim().length === 0) {
    return [];
  }

  // If content is smaller than min chunk size
  const contentChars = content.trim().length;
  const minChars = opts.minChunkSize * 4;

  if (contentChars < minChars) {
    // If explicit minChunkSize was passed, respect it and return empty
    if (options?.minChunkSize !== undefined) {
      return [];
    }
    // Otherwise, return as single chunk for small documents
    const sectionTitle = extractSectionTitle(content.trim());
    return [createChunk(content.trim(), 0, 0, contentChars, sectionTitle)];
  }

  // First, split by sections if enabled
  if (opts.preserveSections) {
    return chunkBySections(content, opts);
  }

  // Otherwise, use simple chunking
  return chunkSimple(content, opts);
}

/**
 * Chunk content preserving section boundaries
 */
function chunkBySections(
  content: string,
  opts: Required<ChunkingOptions>
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const maxChars = opts.maxTokens * 4;
  const overlapChars = opts.overlap * 4;
  const minChars = opts.minChunkSize * 4;

  // Split by sections (headers or double newlines)
  const sections = splitIntoSections(content);

  let currentChunk: string[] = [];
  let currentLength = 0;
  let currentStart = 0;
  let currentSection: string | undefined;
  let pageNumber: number | undefined;

  for (const section of sections) {
    const sectionTitle = extractSectionTitle(section.content);
    const sectionTokens = estimateTokens(section.content);

    // If section is too large, split it further
    if (sectionTokens > opts.maxTokens) {
      // First, save current chunk if any
      if (currentChunk.length > 0) {
        const chunkContent = currentChunk.join("\n\n");
        if (chunkContent.length >= minChars) {
          chunks.push(
            createChunk(
              chunkContent,
              chunks.length,
              currentStart,
              currentStart + chunkContent.length,
              currentSection,
              pageNumber
            )
          );
        }
        currentChunk = [];
        currentLength = 0;
      }

      // Split large section into smaller chunks
      const subChunks = chunkLargeSection(section.content, opts, chunks.length);
      for (const subChunk of subChunks) {
        subChunk.sectionTitle = sectionTitle;
        chunks.push(subChunk);
      }

      currentStart = section.start + section.content.length;
      currentSection = undefined;
      continue;
    }

    // Check if adding this section would exceed max size
    if (currentLength + section.content.length > maxChars && currentChunk.length > 0) {
      // Save current chunk
      const chunkContent = currentChunk.join("\n\n");
      if (chunkContent.length >= minChars) {
        chunks.push(
          createChunk(
            chunkContent,
            chunks.length,
            currentStart,
            currentStart + chunkContent.length,
            currentSection,
            pageNumber
          )
        );
      }

      // Start new chunk with overlap
      const overlap = getOverlap(currentChunk, overlapChars);
      currentChunk = overlap ? [overlap] : [];
      currentLength = overlap?.length || 0;
      currentStart = section.start - (overlap?.length || 0);
    }

    currentChunk.push(section.content);
    currentLength += section.content.length;

    if (sectionTitle && !currentSection) {
      currentSection = sectionTitle;
    }

    // Detect page numbers
    const pageMatch = section.content.match(/page\s*(\d+)/i);
    if (pageMatch) {
      pageNumber = parseInt(pageMatch[1], 10);
    }
  }

  // Add final chunk
  if (currentChunk.length > 0) {
    const chunkContent = currentChunk.join("\n\n");
    if (chunkContent.length >= minChars) {
      chunks.push(
        createChunk(
          chunkContent,
          chunks.length,
          currentStart,
          currentStart + chunkContent.length,
          currentSection,
          pageNumber
        )
      );
    }
  }

  return chunks;
}

/**
 * Simple chunking without section awareness
 */
function chunkSimple(
  content: string,
  opts: Required<ChunkingOptions>
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const maxChars = opts.maxTokens * 4;
  const overlapChars = opts.overlap * 4;
  const minChars = opts.minChunkSize * 4;

  let start = 0;

  while (start < content.length) {
    let end = Math.min(start + maxChars, content.length);

    // Try to break at sentence boundary
    if (end < content.length) {
      const breakPoint = findBreakPoint(content, start, end);
      if (breakPoint > start) {
        end = breakPoint;
      }
    }

    const chunkContent = content.substring(start, end).trim();

    if (chunkContent.length >= minChars) {
      chunks.push(createChunk(chunkContent, chunks.length, start, end));
    }

    // Move to next position with overlap
    const nextStart = end - overlapChars;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

/**
 * Split large section into smaller chunks
 */
function chunkLargeSection(
  content: string,
  opts: Required<ChunkingOptions>,
  startIndex: number
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const maxChars = opts.maxTokens * 4;
  const overlapChars = Math.min(opts.overlap * 4, maxChars - 1);
  const minChars = opts.minChunkSize * 4;

  let start = 0;
  let chunkIndex = startIndex;

  while (start < content.length) {
    let end = Math.min(start + maxChars, content.length);

    // Try to break at sentence or paragraph boundary
    if (end < content.length) {
      const breakPoint = findBreakPoint(content, start, end);
      if (breakPoint > start) {
        end = breakPoint;
      }
    }

    const chunkContent = content.substring(start, end).trim();

    if (chunkContent.length >= minChars) {
      chunks.push(createChunk(chunkContent, chunkIndex++, start, end));
    }

    // Move to next position with overlap
    const nextStart = end - overlapChars;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

/**
 * Split content into sections based on headers and paragraphs
 */
function splitIntoSections(content: string): Array<{ content: string; start: number }> {
  const sections: Array<{ content: string; start: number }> = [];

  // Split by markdown headers or double newlines
  const parts = content.split(/(?=^#{1,6}\s)|(?:\n\n)/m);

  let position = 0;

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.length > 0) {
      sections.push({
        content: trimmed,
        start: content.indexOf(trimmed, position),
      });
      position += part.length;
    }
  }

  return sections;
}

/**
 * Extract section title from content
 */
function extractSectionTitle(content: string): string | undefined {
  const headerMatch = content.match(/^(#{1,6})\s+(.+)$/m);
  if (headerMatch) {
    return headerMatch[2].trim();
  }

  // Check for title-like first line
  const firstLine = content.split("\n")[0].trim();
  if (
    firstLine.length > 0 &&
    firstLine.length <= 100 &&
    !firstLine.match(/^[a-z]/) // Starts with capital letter
  ) {
    return firstLine;
  }

  return undefined;
}

/**
 * Find a good break point for chunking
 */
function findBreakPoint(text: string, start: number, end: number): number {
  // Look for paragraph break
  const lastParagraph = text.lastIndexOf("\n\n", end);
  if (lastParagraph > start + (end - start) / 2) {
    return lastParagraph + 2;
  }

  // Look for sentence break
  const sentenceEnds = [". ", "! ", "? ", ".\n", "!\n", "?\n"];
  let bestBreak = -1;

  for (const ending of sentenceEnds) {
    const pos = text.lastIndexOf(ending, end);
    if (pos > start + (end - start) / 2 && pos > bestBreak) {
      bestBreak = pos + ending.length;
    }
  }

  if (bestBreak > 0) return bestBreak;

  // Fall back to word boundary
  const lastSpace = text.lastIndexOf(" ", end);
  if (lastSpace > start) return lastSpace;

  return end;
}

/**
 * Get overlap text from previous chunks
 */
function getOverlap(chunks: string[], maxLength: number): string | null {
  if (chunks.length === 0) return null;

  const lastChunk = chunks[chunks.length - 1];
  if (lastChunk.length <= maxLength) return lastChunk;

  // Get last N characters at sentence boundary
  const sentences = lastChunk.split(/(?<=[.!?])\s+/);
  let overlap = "";

  for (let i = sentences.length - 1; i >= 0; i--) {
    if ((overlap + sentences[i]).length > maxLength) break;
    overlap = sentences[i] + (overlap ? " " + overlap : "");
  }

  return overlap || lastChunk.substring(lastChunk.length - maxLength);
}

/**
 * Create a document chunk
 */
function createChunk(
  content: string,
  index: number,
  startChar: number,
  endChar: number,
  sectionTitle?: string,
  pageNumber?: number
): DocumentChunk {
  return {
    id: uuidv4(),
    content,
    chunkIndex: index,
    startChar,
    endChar,
    tokenCount: estimateTokens(content),
    sectionTitle,
    pageNumber,
  };
}

/**
 * Merge small chunks together
 */
export function mergeSmallChunks(
  chunks: DocumentChunk[],
  minTokens: number = 100
): DocumentChunk[] {
  if (chunks.length <= 1) return chunks;

  const merged: DocumentChunk[] = [];
  let current: DocumentChunk | null = null;

  for (const chunk of chunks) {
    if (!current) {
      current = { ...chunk };
      continue;
    }

    // Merge if current chunk is too small
    if (current.tokenCount < minTokens) {
      current = {
        ...current,
        content: current.content + "\n\n" + chunk.content,
        endChar: chunk.endChar,
        tokenCount: current.tokenCount + chunk.tokenCount,
        sectionTitle: current.sectionTitle || chunk.sectionTitle,
        pageNumber: current.pageNumber || chunk.pageNumber,
      };
    } else {
      merged.push(current);
      current = { ...chunk };
    }
  }

  if (current) {
    merged.push(current);
  }

  return merged;
}
