/**
 * YouTube Transcript Extractor
 */

import { BaseExtractor } from "./base";
import type { ExtractedDocument, DocumentType, DocumentMetadata } from "../types";

// Dynamic import for youtube-transcript
async function fetchYouTubeTranscript(videoId: string) {
  const { YoutubeTranscript } = await import("youtube-transcript");
  return YoutubeTranscript.fetchTranscript(videoId);
}

export class YouTubeExtractor extends BaseExtractor {
  readonly supportedTypes: DocumentType[] = ["youtube"];
  readonly mimeTypes = ["video/youtube"];

  async extract(
    input: string,
    metadata?: Partial<DocumentMetadata>
  ): Promise<ExtractedDocument> {
    const url = input;
    const videoId = this.extractVideoId(url);

    if (!videoId) {
      throw new Error("Invalid YouTube URL: Could not extract video ID");
    }

    // Fetch transcript
    const transcriptItems = await fetchYouTubeTranscript(videoId);

    if (!transcriptItems || transcriptItems.length === 0) {
      throw new Error(
        "No transcript available for this video. The video may not have captions."
      );
    }

    // Combine transcript segments
    const content = this.formatTranscript(transcriptItems);

    // Fetch video metadata
    const videoMetadata = await this.fetchVideoMetadata(videoId);

    const docMetadata = this.calculateMetadata(content, {
      title: videoMetadata.title,
      author: videoMetadata.channelTitle,
      sourceUrl: url,
      mimeType: "video/youtube",
      ...metadata,
    });

    return {
      content,
      type: "youtube",
      metadata: docMetadata,
    };
  }

  private extractVideoId(url: string): string | null {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/, // Direct video ID
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    return null;
  }

  private formatTranscript(
    items: Array<{ text: string; offset: number; duration: number }>
  ): string {
    // Group by approximate paragraphs (every ~30 seconds or sentence endings)
    const paragraphs: string[] = [];
    let currentParagraph: string[] = [];
    let lastOffset = 0;

    for (const item of items) {
      const text = item.text
        .replace(/\[.*?\]/g, "") // Remove [Music], [Applause], etc.
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .trim();

      if (!text) continue;

      // Start new paragraph every 30 seconds or at sentence endings
      if (item.offset - lastOffset > 30000 || text.match(/[.!?]$/)) {
        currentParagraph.push(text);
        paragraphs.push(currentParagraph.join(" "));
        currentParagraph = [];
      } else {
        currentParagraph.push(text);
      }

      lastOffset = item.offset;
    }

    // Add remaining text
    if (currentParagraph.length > 0) {
      paragraphs.push(currentParagraph.join(" "));
    }

    return paragraphs.filter((p) => p.trim().length > 0).join("\n\n");
  }

  private async fetchVideoMetadata(
    videoId: string
  ): Promise<{ title: string; channelTitle: string }> {
    try {
      // Try to fetch video page for metadata
      const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; StudyOS/1.0)",
        },
      });

      if (!response.ok) {
        return { title: `YouTube Video ${videoId}`, channelTitle: "Unknown" };
      }

      const html = await response.text();

      // Extract title
      const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
      const title = titleMatch
        ? titleMatch[1].replace(" - YouTube", "").trim()
        : `YouTube Video ${videoId}`;

      // Extract channel name
      const channelMatch = html.match(/"ownerChannelName":"([^"]+)"/);
      const channelTitle = channelMatch ? channelMatch[1] : "Unknown";

      return { title, channelTitle };
    } catch {
      return { title: `YouTube Video ${videoId}`, channelTitle: "Unknown" };
    }
  }
}
