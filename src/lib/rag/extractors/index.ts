/**
 * Document Extractors
 */

import { BaseExtractor } from "./base";
import { PDFExtractor } from "./pdf";
import { DOCXExtractor } from "./docx";
import { TextExtractor } from "./text";
import { URLExtractor } from "./url";
import { YouTubeExtractor } from "./youtube";
import type { DocumentType, ExtractedDocument, DocumentMetadata } from "../types";

export { BaseExtractor, PDFExtractor, DOCXExtractor, TextExtractor, URLExtractor, YouTubeExtractor };

const extractors: BaseExtractor[] = [
  new PDFExtractor(),
  new DOCXExtractor(),
  new TextExtractor(),
  new URLExtractor(),
  new YouTubeExtractor(),
];

/**
 * Get the appropriate extractor for a document type
 */
export function getExtractor(type: DocumentType): BaseExtractor {
  const extractor = extractors.find((e) => e.supports(type));
  if (!extractor) {
    throw new Error(`No extractor available for document type: ${type}`);
  }
  return extractor;
}

/**
 * Get extractor by MIME type
 */
export function getExtractorByMime(mimeType: string): BaseExtractor | null {
  return extractors.find((e) => e.supportsMime(mimeType)) || null;
}

/**
 * Detect document type from file name or URL
 */
export function detectDocumentType(input: string): DocumentType {
  const lowered = input.toLowerCase();

  // Check for YouTube URLs
  if (
    lowered.includes("youtube.com") ||
    lowered.includes("youtu.be") ||
    lowered.match(/^[a-zA-Z0-9_-]{11}$/)
  ) {
    return "youtube";
  }

  // Check for URLs
  if (lowered.startsWith("http://") || lowered.startsWith("https://")) {
    return "url";
  }

  // Check file extensions
  if (lowered.endsWith(".pdf")) return "pdf";
  if (lowered.endsWith(".docx")) return "docx";
  if (lowered.endsWith(".md") || lowered.endsWith(".markdown")) return "md";
  if (lowered.endsWith(".txt")) return "txt";

  // Default to text
  return "txt";
}

/**
 * Extract content from any supported document type
 */
export async function extractDocument(
  input: Buffer | string,
  type: DocumentType,
  metadata?: Partial<DocumentMetadata>
): Promise<ExtractedDocument> {
  const extractor = getExtractor(type);
  return extractor.extract(input, metadata);
}

/**
 * Extract content with auto-detection
 */
export async function extractDocumentAuto(
  input: Buffer | string,
  fileNameOrUrl?: string,
  mimeType?: string,
  metadata?: Partial<DocumentMetadata>
): Promise<ExtractedDocument> {
  let type: DocumentType;

  if (mimeType) {
    const extractor = getExtractorByMime(mimeType);
    if (extractor) {
      return extractor.extract(input, metadata);
    }
  }

  if (fileNameOrUrl) {
    type = detectDocumentType(fileNameOrUrl);
  } else if (typeof input === "string") {
    type = detectDocumentType(input);
  } else {
    throw new Error("Cannot auto-detect document type without file name or URL");
  }

  return extractDocument(input, type, { ...metadata, fileName: fileNameOrUrl });
}
