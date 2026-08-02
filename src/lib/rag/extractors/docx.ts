/**
 * DOCX Document Extractor
 * Uses dynamic import for mammoth to reduce initial bundle size
 */

import { BaseExtractor } from "./base";
import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";
import { logger } from "@/lib/logging/logger";

export class DOCXExtractor extends BaseExtractor {
  readonly supportedTypes: DocumentType[] = ["docx"];
  readonly mimeTypes = [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  async extract(
    input: Buffer,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument> {
    // Dynamic import to reduce bundle size (mammoth is ~600KB)
    const mammoth = await import("mammoth");

    // Extract raw text with minimal formatting
    const result = await mammoth.extractRawText({ buffer: input });

    const content = this.cleanText(result.value);
    const docMetadata = this.calculateMetadata(content, {
      title: metadata?.fileName?.replace(".docx", ""),
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ...metadata,
    });

    // Log any warnings
    if (result.messages.length > 0) {
      logger.warn("DOCX extraction warnings", { messages: result.messages });
    }

    return {
      content,
      type: "docx",
      metadata: docMetadata,
    };
  }
}
