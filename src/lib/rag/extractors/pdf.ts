/**
 * PDF Document Extractor
 */

import { BaseExtractor } from "./base";
import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";

// Dynamic import for pdf-parse due to ESM compatibility
async function parsePDF(buffer: Buffer) {
  // @ts-expect-error - pdf-parse has complex ESM/CJS export
  const pdfParse = (await import("pdf-parse")).default || (await import("pdf-parse"));
  return pdfParse(buffer);
}

export class PDFExtractor extends BaseExtractor {
  readonly supportedTypes: DocumentType[] = ["pdf"];
  readonly mimeTypes = ["application/pdf"];

  async extract(
    input: Buffer,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument> {
    const data = await parsePDF(input);

    const content = this.cleanText(data.text);
    const docMetadata = this.calculateMetadata(content, {
      title: data.info?.Title || metadata?.fileName?.replace(".pdf", ""),
      author: data.info?.Author,
      pageCount: data.numpages,
      mimeType: "application/pdf",
      ...metadata,
    });

    return {
      content,
      type: "pdf",
      metadata: docMetadata,
    };
  }

  protected override cleanText(text: string): string {
    let cleaned = super.cleanText(text);

    // Remove page numbers and common PDF artifacts
    cleaned = cleaned
      .replace(/Page \d+ of \d+/gi, "")
      .replace(/^\d+$/gm, "") // Standalone page numbers
      .replace(/\f/g, "\n\n"); // Form feed characters

    return cleaned.trim();
  }
}
