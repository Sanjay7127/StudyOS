/**
 * RAG (Retrieval-Augmented Generation) Types
 */

export type DocumentType = "pdf" | "docx" | "txt" | "md" | "url" | "youtube";

export interface ExtractedDocument {
  content: string;
  type: DocumentType;
  metadata: DocumentMetadata;
}

export interface DocumentMetadata {
  title?: string;
  author?: string;
  pageCount?: number;
  wordCount: number;
  characterCount: number;
  language?: string;
  sourceUrl?: string;
  fileName?: string;
  mimeType?: string;
  createdAt?: string;
  extractedAt: string;
}

export interface DocumentChunk {
  id: string;
  content: string;
  chunkIndex: number;
  startChar: number;
  endChar: number;
  tokenCount: number;
  sectionTitle?: string;
  pageNumber?: number;
  metadata?: Record<string, unknown>;
}

export interface ChunkingOptions {
  maxTokens?: number;
  overlap?: number;
  preserveSections?: boolean;
  minChunkSize?: number;
}

export interface Embedding {
  id: string;
  chunkId: string;
  vector: number[];
  model: string;
  modelVersion?: string;
}

export interface EmbeddingOptions {
  model?: string;
  batchSize?: number;
  cacheEnabled?: boolean;
}

export interface SearchResult {
  chunkId: string;
  content: string;
  similarity: number;
  chunkIndex: number;
  sectionTitle?: string;
  pageNumber?: number;
}

export interface HybridSearchResult extends SearchResult {
  combinedScore: number;
  semanticScore: number;
  keywordScore: number;
}

export interface SearchOptions {
  type: "semantic" | "keyword" | "hybrid";
  topK?: number;
  threshold?: number;
  materialId?: string;
  semanticWeight?: number;
  keywordWeight?: number;
}

export interface Citation {
  chunkId: string;
  contentPreview: string;
  confidence: number;
  pageNumber?: number;
  sectionTitle?: string;
  highlightedText?: string;
}

export interface RAGResponse {
  answer: string;
  citations: Citation[];
  confidenceScore: number;
  explanationMode: "standard" | "simple" | "exam_focused";
  tokensUsed: {
    prompt: number;
    completion: number;
    total: number;
  };
}

export interface RAGChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
  confidenceScore?: number;
  explanationMode?: "standard" | "simple" | "exam_focused";
  createdAt: Date;
}

export interface RAGChatSession {
  id: string;
  userId: string;
  materialId: string;
  title: string;
  messages: RAGChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProcessingProgress {
  stage: "extracting" | "chunking" | "embedding" | "indexing" | "complete" | "error";
  progress: number;
  currentStep?: string;
  totalSteps?: number;
  error?: string;
}

export interface ProcessingResult {
  success: boolean;
  documentId: string;
  chunkCount: number;
  embeddingCount: number;
  processingTimeMs: number;
  error?: string;
}
