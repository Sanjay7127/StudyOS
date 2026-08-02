/**
 * Token Counter Utility
 * Estimates token counts for text (useful for context management)
 */

export class TokenCounter {
  /**
   * Estimate token count for text
   * Uses a simple heuristic: ~4 characters per token for English text
   * This is an approximation; actual tokenization varies by model
   */
  static estimate(text: string): number {
    if (!text) return 0;
    // Average of ~4 characters per token for English
    // Add extra for special characters and formatting
    return Math.ceil(text.length / 4);
  }

  /**
   * Estimate tokens for a JSON object
   */
  static estimateJSON(obj: unknown): number {
    return this.estimate(JSON.stringify(obj));
  }

  /**
   * Check if content fits within token limit
   */
  static fitsInContext(text: string, maxTokens: number): boolean {
    return this.estimate(text) <= maxTokens;
  }

  /**
   * Truncate text to fit within token limit
   */
  static truncateToFit(text: string, maxTokens: number): string {
    const estimatedTokens = this.estimate(text);
    if (estimatedTokens <= maxTokens) return text;

    // Approximate character limit
    const charLimit = maxTokens * 4;
    return text.substring(0, charLimit) + "...";
  }

  /**
   * Split text into chunks that fit within token limits
   */
  static splitIntoChunks(
    text: string,
    maxTokensPerChunk: number,
    overlap: number = 100
  ): string[] {
    if (!text || text.length === 0) return [];

    const chunks: string[] = [];
    const charLimit = maxTokensPerChunk * 4;
    // Ensure overlap is less than chunk size to guarantee progress
    const effectiveOverlap = Math.min(overlap * 4, charLimit - 1);

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + charLimit, text.length);

      // Try to break at sentence or paragraph boundary
      if (end < text.length) {
        const breakPoint = this.findBreakPoint(text, start, end);
        if (breakPoint > start) {
          end = breakPoint;
        }
      }

      const chunk = text.substring(start, end).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }

      // Calculate next start position, ensuring we always advance
      const nextStart = end - effectiveOverlap;
      start = nextStart > start ? nextStart : end;
    }

    return chunks;
  }

  /**
   * Find a good break point (end of sentence or paragraph)
   */
  private static findBreakPoint(
    text: string,
    start: number,
    end: number
  ): number {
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
   * Calculate total tokens for messages
   */
  static estimateMessages(
    messages: { role: string; content: string }[]
  ): number {
    let total = 0;
    for (const msg of messages) {
      // Add overhead for message structure (~4 tokens per message)
      total += 4;
      total += this.estimate(msg.content);
    }
    return total;
  }
}
