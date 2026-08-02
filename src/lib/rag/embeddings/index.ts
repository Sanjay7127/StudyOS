/**
 * Embedding Service
 * Generates vector embeddings for text using OpenAI's API
 */

import OpenAI from "openai";
import CryptoJS from "crypto-js";
import { createClient } from "@/lib/supabase/server";
import type { EmbeddingOptions } from "../types";

const DEFAULT_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;
const MAX_BATCH_SIZE = 100;
const MAX_TOKENS_PER_REQUEST = 8000;

interface EmbeddingResult {
  embedding: number[];
  model: string;
  tokensUsed: number;
}

interface BatchEmbeddingResult {
  embeddings: number[][];
  model: string;
  totalTokensUsed: number;
}

/**
 * Create OpenAI client
 */
function getOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(
  text: string,
  options?: EmbeddingOptions
): Promise<EmbeddingResult> {
  const model = options?.model || DEFAULT_MODEL;

  // Check cache first
  if (options?.cacheEnabled !== false) {
    const cached = await getCachedEmbedding(text, model);
    if (cached) {
      return {
        embedding: cached,
        model,
        tokensUsed: 0,
      };
    }
  }

  const client = getOpenAIClient();

  const response = await client.embeddings.create({
    model,
    input: text,
  });

  const embedding = response.data[0].embedding;
  const tokensUsed = response.usage.total_tokens;

  // Cache the embedding
  if (options?.cacheEnabled !== false) {
    await cacheEmbedding(text, embedding, model).catch(console.error);
  }

  return {
    embedding,
    model,
    tokensUsed,
  };
}

/**
 * Generate embeddings for multiple texts in batches
 */
export async function generateEmbeddingsBatch(
  texts: string[],
  options?: EmbeddingOptions
): Promise<BatchEmbeddingResult> {
  const model = options?.model || DEFAULT_MODEL;
  const batchSize = options?.batchSize || MAX_BATCH_SIZE;

  const allEmbeddings: number[][] = [];
  let totalTokensUsed = 0;

  // Process in batches
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);

    // Check cache for each text in batch
    const cachedResults: (number[] | null)[] = [];
    const uncachedTexts: string[] = [];
    const uncachedIndices: number[] = [];

    if (options?.cacheEnabled !== false) {
      for (let j = 0; j < batch.length; j++) {
        const cached = await getCachedEmbedding(batch[j], model);
        cachedResults[j] = cached;
        if (!cached) {
          uncachedTexts.push(batch[j]);
          uncachedIndices.push(j);
        }
      }
    } else {
      uncachedTexts.push(...batch);
      for (let j = 0; j < batch.length; j++) {
        uncachedIndices.push(j);
        cachedResults[j] = null;
      }
    }

    // Generate embeddings for uncached texts
    let newEmbeddings: number[][] = [];
    if (uncachedTexts.length > 0) {
      const client = getOpenAIClient();

      // Further split if total tokens would exceed limit
      const batchResults = await generateEmbeddingsWithTokenLimit(
        client,
        uncachedTexts,
        model
      );

      newEmbeddings = batchResults.embeddings;
      totalTokensUsed += batchResults.tokensUsed;

      // Cache new embeddings
      if (options?.cacheEnabled !== false) {
        for (let j = 0; j < uncachedTexts.length; j++) {
          await cacheEmbedding(uncachedTexts[j], newEmbeddings[j], model).catch(
            console.error
          );
        }
      }
    }

    // Merge cached and new embeddings
    const batchEmbeddings: number[][] = [];
    let newIdx = 0;

    for (let j = 0; j < batch.length; j++) {
      if (cachedResults[j]) {
        batchEmbeddings.push(cachedResults[j]!);
      } else {
        batchEmbeddings.push(newEmbeddings[newIdx++]);
      }
    }

    allEmbeddings.push(...batchEmbeddings);
  }

  return {
    embeddings: allEmbeddings,
    model,
    totalTokensUsed,
  };
}

/**
 * Generate embeddings respecting token limits
 */
async function generateEmbeddingsWithTokenLimit(
  client: OpenAI,
  texts: string[],
  model: string
): Promise<{ embeddings: number[][]; tokensUsed: number }> {
  const embeddings: number[][] = [];
  let tokensUsed = 0;

  // Estimate tokens and batch appropriately
  let currentBatch: string[] = [];
  let currentTokenEstimate = 0;

  for (const text of texts) {
    const textTokens = Math.ceil(text.length / 4); // Rough estimate

    if (currentTokenEstimate + textTokens > MAX_TOKENS_PER_REQUEST && currentBatch.length > 0) {
      // Process current batch
      const response = await client.embeddings.create({
        model,
        input: currentBatch,
      });

      for (const data of response.data) {
        embeddings.push(data.embedding);
      }
      tokensUsed += response.usage.total_tokens;

      currentBatch = [];
      currentTokenEstimate = 0;
    }

    currentBatch.push(text);
    currentTokenEstimate += textTokens;
  }

  // Process remaining batch
  if (currentBatch.length > 0) {
    const response = await client.embeddings.create({
      model,
      input: currentBatch,
    });

    for (const data of response.data) {
      embeddings.push(data.embedding);
    }
    tokensUsed += response.usage.total_tokens;
  }

  return { embeddings, tokensUsed };
}

/**
 * Hash text for cache key
 */
function hashText(text: string): string {
  return CryptoJS.SHA256(text).toString();
}

/**
 * Get cached embedding
 */
async function getCachedEmbedding(text: string, model: string): Promise<number[] | null> {
  try {
    const supabase = await createClient();
    const textHash = hashText(text);

    const { data, error } = await supabase
      .from("embedding_cache")
      .select("embedding")
      .eq("text_hash", textHash)
      .eq("model", model)
      .single();

    if (error || !data) return null;

    // Update hit count
    await supabase
      .from("embedding_cache")
      .update({
        hit_count: (data as { hit_count?: number }).hit_count || 0 + 1,
        last_accessed: new Date().toISOString(),
      })
      .eq("text_hash", textHash);

    // Parse the embedding from the stored format
    const embedding = data.embedding;
    if (typeof embedding === "string") {
      // pgvector stores as string like "[0.1,0.2,...]"
      return JSON.parse(embedding.replace(/^\[|\]$/g, "").split(",").map(Number) as unknown as string);
    }

    return embedding as unknown as number[];
  } catch {
    return null;
  }
}

/**
 * Cache an embedding
 */
async function cacheEmbedding(
  text: string,
  embedding: number[],
  model: string
): Promise<void> {
  try {
    const supabase = await createClient();
    const textHash = hashText(text);

    // Format embedding for pgvector
    const embeddingStr = `[${embedding.join(",")}]`;

    await supabase.from("embedding_cache").upsert(
      {
        text_hash: textHash,
        text_preview: text.substring(0, 100),
        embedding: embeddingStr,
        model,
        hit_count: 0,
        last_accessed: new Date().toISOString(),
      },
      {
        onConflict: "text_hash",
      }
    );
  } catch (error) {
    console.error("Failed to cache embedding:", error);
  }
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Embeddings must have the same dimension");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (normA * normB);
}

/**
 * Get the embedding dimension for a model
 */
export function getEmbeddingDimension(model: string = DEFAULT_MODEL): number {
  const dimensions: Record<string, number> = {
    "text-embedding-3-small": 1536,
    "text-embedding-3-large": 3072,
    "text-embedding-ada-002": 1536,
  };

  return dimensions[model] || EMBEDDING_DIMENSION;
}
