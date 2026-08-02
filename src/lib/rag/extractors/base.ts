/**
 * Base Document Extractor
 */

import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";

export abstract class BaseExtractor {
  abstract readonly supportedTypes: DocumentType[];
  abstract readonly mimeTypes: string[];

  abstract extract(
    input: Buffer | string,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument>;

  supports(type: DocumentType): boolean {
    return this.supportedTypes.includes(type);
  }

  supportsMime(mimeType: string): boolean {
    return this.mimeTypes.includes(mimeType);
  }

  protected calculateMetadata(
    content: string,
    additionalMetadata?: Partial<DocumentMetadata>
  ): DocumentMetadata {
    const words = content.split(/\s+/).filter((w) => w.length > 0);

    return {
      wordCount: words.length,
      characterCount: content.length,
      extractedAt: new Date().toISOString(),
      ...additionalMetadata,
    };
  }

  protected cleanText(text: string): string {
    return text
      .replace(/\r\n/g, "\n") // Normalize line endings
      .replace(/\r/g, "\n")
      .replace(/\t/g, " ") // Replace tabs with single space
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "") // Remove control characters
      .replace(/ {2,}/g, " ") // Normalize multiple spaces to single space
      .replace(/\n{3,}/g, "\n\n") // Limit consecutive newlines
      .trim();
  }
}
