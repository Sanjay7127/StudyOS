/**
 * Plain Text and Markdown Extractor
 */

import { BaseExtractor } from "./base";
import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";

export class TextExtractor extends BaseExtractor {
  readonly supportedTypes: DocumentType[] = ["txt", "md"];
  readonly mimeTypes = ["text/plain", "text/markdown"];

  async extract(
    input: Buffer | string,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument> {
    const rawContent = typeof input === "string" ? input : input.toString("utf-8");
    const content = this.cleanText(rawContent);

    // Detect if it's markdown
    const isMarkdown = this.detectMarkdown(content);
    const type: DocumentType = isMarkdown ? "md" : "txt";

    const docMetadata = this.calculateMetadata(content, {
      title: this.extractTitle(content, isMarkdown) || metadata?.fileName,
      mimeType: isMarkdown ? "text/markdown" : "text/plain",
      ...metadata,
    });

    return {
      content,
      type,
      metadata: docMetadata,
    };
  }

  private detectMarkdown(content: string): boolean {
    const markdownPatterns = [
      /^#{1,6}\s+.+$/m, // Headers
      /^\*\*[^*]+\*\*/, // Bold
      /^\*[^*]+\*/, // Italic
      /^\[.+\]\(.+\)/, // Links
      /^```[\s\S]+```/, // Code blocks
      /^\|.+\|.+\|$/m, // Tables
      /^- .+$/m, // Lists
      /^\d+\. .+$/m, // Numbered lists
    ];

    return markdownPatterns.some((pattern) => pattern.test(content));
  }

  private extractTitle(content: string, isMarkdown: boolean): string | undefined {
    if (isMarkdown) {
      // Try to find first heading
      const headerMatch = content.match(/^#\s+(.+)$/m);
      if (headerMatch) return headerMatch[1].trim();
    }

    // Use first line if it's short enough
    const firstLine = content.split("\n")[0].trim();
    if (firstLine.length > 0 && firstLine.length <= 100) {
      return firstLine;
    }

    return undefined;
  }
}
