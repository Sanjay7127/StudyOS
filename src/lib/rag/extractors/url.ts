/**
 * URL/Website Content Extractor
 */

import { BaseExtractor } from "./base";
import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";

export class URLExtractor extends BaseExtractor {
  readonly supportedTypes: DocumentType[] = ["url"];
  readonly mimeTypes = ["text/html"];

  async extract(
    input: string,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument> {
    const url = input;

    // Fetch the webpage
    const response = await fetch(url, {
      headers: {
        "User-Agent": "StudyOS Learning Bot/1.0",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const content = this.extractContent(html);
    const title = this.extractTitle(html);

    const docMetadata = this.calculateMetadata(content, {
      title,
      sourceUrl: url,
      mimeType: "text/html",
      ...metadata,
    });

    return {
      content,
      type: "url",
      metadata: docMetadata,
    };
  }

  private extractContent(html: string): string {
    // Remove scripts, styles, and other non-content elements
    let cleaned = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "")
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "")
      .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, "")
      .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "");

    // Try to extract main content
    const mainMatch =
      cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
      cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
      cleaned.match(/<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

    if (mainMatch) {
      cleaned = mainMatch[1];
    }

    // Convert HTML to plain text
    cleaned = this.htmlToText(cleaned);

    return this.cleanText(cleaned);
  }

  private htmlToText(html: string): string {
    return html
      // Convert headings to text with newlines
      .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n\n$1\n\n")
      // Convert paragraphs
      .replace(/<p[^>]*>(.*?)<\/p>/gi, "\n$1\n")
      // Convert line breaks
      .replace(/<br\s*\/?>/gi, "\n")
      // Convert list items
      .replace(/<li[^>]*>(.*?)<\/li>/gi, "\n- $1")
      // Remove all other HTML tags
      .replace(/<[^>]+>/g, " ")
      // Decode HTML entities
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&[a-z]+;/gi, " ")
      // Clean up whitespace
      .replace(/\s+/g, " ")
      .replace(/\n\s*\n/g, "\n\n")
      .trim();
  }

  private extractTitle(html: string): string | undefined {
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    if (titleMatch) {
      return titleMatch[1]
        .replace(/<[^>]+>/g, "")
        .replace(/&[a-z]+;/gi, " ")
        .trim();
    }

    const h1Match = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
    if (h1Match) {
      return h1Match[1].replace(/<[^>]+>/g, "").trim();
    }

    return undefined;
  }
}
