/**
 * RAG Retrieval Service
 * Handles semantic, keyword, and hybrid search
 */

import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "../embeddings";
import type { SearchResult, HybridSearchResult, SearchOptions, Citation } from "../types";

const DEFAULT_TOP_K = 5;
const DEFAULT_THRESHOLD = 0.7;
const DEFAULT_SEMANTIC_WEIGHT = 0.7;
const DEFAULT_KEYWORD_WEIGHT = 0.3;

/**
 * Perform retrieval based on search options
 */
export async function retrieve(
  query: string,
  userId: string,
  options?: SearchOptions
): Promise<SearchResult[] | HybridSearchResult[]> {
  const searchType = options?.type || "hybrid";

  switch (searchType) {
    case "semantic":
      return semanticSearch(query, userId, options);
    case "keyword":
      return keywordSearch(query, userId, options);
    case "hybrid":
      return hybridSearch(query, userId, options);
    default:
      return hybridSearch(query, userId, options);
  }
}

/**
 * Semantic search using vector similarity
 */
export async function semanticSearch(
  query: string,
  userId: string,
  options?: SearchOptions
): Promise<SearchResult[]> {
  const startTime = Date.now();
  const supabase = await createClient();

  // Generate query embedding
  const { embedding } = await generateEmbedding(query);

  // Format embedding for pgvector
  const embeddingStr = `[${embedding.join(",")}]`;

  // Call the semantic search function
  const { data, error } = await supabase.rpc("search_chunks_semantic", {
    query_embedding: embeddingStr,
    match_user_id: userId,
    match_material_id: options?.materialId || null,
    match_count: options?.topK || DEFAULT_TOP_K,
    match_threshold: options?.threshold || DEFAULT_THRESHOLD,
  });

  if (error) {
    console.error("Semantic search error:", error);
    throw new Error(`Semantic search failed: ${error.message}`);
  }

  // Log the retrieval
  await logRetrieval(
    supabase,
    userId,
    query,
    embeddingStr,
    "semantic",
    options?.topK || DEFAULT_TOP_K,
    options?.threshold || DEFAULT_THRESHOLD,
    data?.map((r: SearchResult) => r.chunkId) || [],
    data?.map((r: SearchResult) => r.similarity) || [],
    Date.now() - startTime,
    options?.materialId
  );

  return (data || []).map((row: {
    chunk_id: string;
    content: string;
    similarity: number;
    chunk_index: number;
    section_title?: string;
    page_number?: number;
  }) => ({
    chunkId: row.chunk_id,
    content: row.content,
    similarity: row.similarity,
    chunkIndex: row.chunk_index,
    sectionTitle: row.section_title,
    pageNumber: row.page_number,
  }));
}

/**
 * Keyword search using full-text search
 */
export async function keywordSearch(
  query: string,
  userId: string,
  options?: SearchOptions
): Promise<SearchResult[]> {
  const startTime = Date.now();
  const supabase = await createClient();

  // Call the keyword search function
  const { data, error } = await supabase.rpc("search_chunks_keyword", {
    query_text: query,
    match_user_id: userId,
    match_material_id: options?.materialId || null,
    match_count: options?.topK || DEFAULT_TOP_K,
  });

  if (error) {
    console.error("Keyword search error:", error);
    throw new Error(`Keyword search failed: ${error.message}`);
  }

  // Log the retrieval
  await logRetrieval(
    supabase,
    userId,
    query,
    null,
    "keyword",
    options?.topK || DEFAULT_TOP_K,
    null,
    data?.map((r: SearchResult) => r.chunkId) || [],
    data?.map((r: { rank: number }) => r.rank) || [],
    Date.now() - startTime,
    options?.materialId
  );

  return (data || []).map((row: {
    chunk_id: string;
    content: string;
    rank: number;
    chunk_index: number;
    section_title?: string;
    page_number?: number;
  }) => ({
    chunkId: row.chunk_id,
    content: row.content,
    similarity: row.rank, // Use rank as similarity for consistency
    chunkIndex: row.chunk_index,
    sectionTitle: row.section_title,
    pageNumber: row.page_number,
  }));
}

/**
 * Hybrid search combining semantic and keyword search
 */
export async function hybridSearch(
  query: string,
  userId: string,
  options?: SearchOptions
): Promise<HybridSearchResult[]> {
  const startTime = Date.now();
  const supabase = await createClient();

  // Generate query embedding
  const { embedding } = await generateEmbedding(query);
  const embeddingStr = `[${embedding.join(",")}]`;

  const semanticWeight = options?.semanticWeight || DEFAULT_SEMANTIC_WEIGHT;
  const keywordWeight = options?.keywordWeight || DEFAULT_KEYWORD_WEIGHT;

  // Call the hybrid search function
  const { data, error } = await supabase.rpc("search_chunks_hybrid", {
    query_embedding: embeddingStr,
    query_text: query,
    match_user_id: userId,
    match_material_id: options?.materialId || null,
    match_count: options?.topK || DEFAULT_TOP_K,
    semantic_weight: semanticWeight,
    keyword_weight: keywordWeight,
  });

  if (error) {
    console.error("Hybrid search error:", error);
    throw new Error(`Hybrid search failed: ${error.message}`);
  }

  // Log the retrieval
  await logRetrieval(
    supabase,
    userId,
    query,
    embeddingStr,
    "hybrid",
    options?.topK || DEFAULT_TOP_K,
    null,
    data?.map((r: HybridSearchResult) => r.chunkId) || [],
    data?.map((r: { combined_score: number }) => r.combined_score) || [],
    Date.now() - startTime,
    options?.materialId
  );

  return (data || []).map((row: {
    chunk_id: string;
    content: string;
    combined_score: number;
    semantic_score: number;
    keyword_score: number;
    chunk_index: number;
    section_title?: string;
    page_number?: number;
  }) => ({
    chunkId: row.chunk_id,
    content: row.content,
    similarity: row.combined_score,
    combinedScore: row.combined_score,
    semanticScore: row.semantic_score,
    keywordScore: row.keyword_score,
    chunkIndex: row.chunk_index,
    sectionTitle: row.section_title,
    pageNumber: row.page_number,
  }));
}

/**
 * Log retrieval for analytics
 */
async function logRetrieval(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  query: string,
  queryEmbedding: string | null,
  searchType: "semantic" | "keyword" | "hybrid",
  topK: number,
  threshold: number | null,
  chunkIds: string[],
  scores: number[],
  latencyMs: number,
  materialId?: string
): Promise<void> {
  try {
    await supabase.from("retrieval_logs").insert({
      user_id: userId,
      material_id: materialId || null,
      query,
      query_embedding: queryEmbedding,
      search_type: searchType,
      top_k: topK,
      similarity_threshold: threshold,
      retrieved_chunk_ids: chunkIds,
      similarity_scores: scores,
      latency_ms: latencyMs,
    });
  } catch (error) {
    console.error("Failed to log retrieval:", error);
  }
}

/**
 * Convert search results to citations
 */
export function resultsToCitations(
  results: SearchResult[],
  previewLength: number = 200
): Citation[] {
  return results.map((result) => ({
    chunkId: result.chunkId,
    contentPreview: truncateText(result.content, previewLength),
    confidence: result.similarity,
    pageNumber: result.pageNumber,
    sectionTitle: result.sectionTitle,
  }));
}

/**
 * Truncate text to a maximum length
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  // Try to truncate at sentence boundary
  const truncated = text.substring(0, maxLength);
  const lastSentence = truncated.lastIndexOf(". ");

  if (lastSentence > maxLength / 2) {
    return truncated.substring(0, lastSentence + 1);
  }

  // Fall back to word boundary
  const lastSpace = truncated.lastIndexOf(" ");
  if (lastSpace > maxLength / 2) {
    return truncated.substring(0, lastSpace) + "...";
  }

  return truncated + "...";
}

/**
 * Rerank results using a simple scoring heuristic
 */
export function rerankResults(
  results: SearchResult[],
  query: string
): SearchResult[] {
  const queryWords = query.toLowerCase().split(/\s+/);

  return results
    .map((result) => {
      const contentLower = result.content.toLowerCase();

      // Boost score for exact phrase match
      let boost = 0;
      if (contentLower.includes(query.toLowerCase())) {
        boost += 0.1;
      }

      // Boost for each query word present
      for (const word of queryWords) {
        if (contentLower.includes(word)) {
          boost += 0.02;
        }
      }

      // Boost for section title match
      if (result.sectionTitle) {
        const titleLower = result.sectionTitle.toLowerCase();
        for (const word of queryWords) {
          if (titleLower.includes(word)) {
            boost += 0.05;
          }
        }
      }

      return {
        ...result,
        similarity: Math.min(1, result.similarity + boost),
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
}

/**
 * Filter results by confidence threshold
 */
export function filterByConfidence(
  results: SearchResult[],
  threshold: number
): SearchResult[] {
  return results.filter((result) => result.similarity >= threshold);
}
