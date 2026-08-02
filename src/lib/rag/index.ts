/**
 * RAG (Retrieval-Augmented Generation) Library
 *
 * Provides document processing, embedding, retrieval, and AI tutoring
 * with source citations for personalized learning.
 */

// Types
export * from "./types";

// Document Extractors
export {
  extractDocument,
  extractDocumentAuto,
  detectDocumentType,
  getExtractor,
  getExtractorByMime,
  PDFExtractor,
  DOCXExtractor,
  TextExtractor,
  URLExtractor,
  YouTubeExtractor,
} from "./extractors";

// Chunking
export { chunkDocument, mergeSmallChunks, estimateTokens } from "./chunking";

// Embeddings
export {
  generateEmbedding,
  generateEmbeddingsBatch,
  cosineSimilarity,
  getEmbeddingDimension,
} from "./embeddings";

// Retrieval
export {
  retrieve,
  semanticSearch,
  keywordSearch,
  hybridSearch,
  resultsToCitations,
  rerankResults,
  filterByConfidence,
} from "./retrieval";

// RAG Tutor
export {
  generateRAGAnswer,
  streamRAGAnswer,
  generateFollowUpQuestions,
} from "./tutor";

// Pipeline
export {
  processDocument,
  processURL,
  reprocessDocument,
  getProcessingStatus,
  deleteRAGData,
} from "./pipeline";
