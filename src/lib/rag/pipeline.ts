/**
 * Document Processing Pipeline
 * Orchestrates extraction, chunking, embedding, and indexing
 */

import { createClient } from "@/lib/supabase/server";
import { extractDocumentAuto } from "./extractors";
import { chunkDocument, mergeSmallChunks } from "./chunking";
import { generateEmbeddingsBatch } from "./embeddings";
import type {
  ProcessingProgress,
  ProcessingResult,
  ChunkingOptions,
  EmbeddingOptions,
} from "./types";

interface ProcessDocumentOptions {
  materialId: string;
  userId: string;
  fileName?: string;
  mimeType?: string;
  sourceUrl?: string;
  chunkingOptions?: ChunkingOptions;
  embeddingOptions?: EmbeddingOptions;
  onProgress?: (progress: ProcessingProgress) => void;
}

/**
 * Process a document through the full RAG pipeline
 */
export async function processDocument(
  input: Buffer | string,
  options: ProcessDocumentOptions
): Promise<ProcessingResult> {
  const startTime = Date.now();
  const { materialId, userId, onProgress } = options;

  try {
    // Stage 1: Extract text
    onProgress?.({
      stage: "extracting",
      progress: 10,
      currentStep: "Extracting text from document",
    });

    const document = await extractDocumentAuto(
      input,
      options.fileName || options.sourceUrl,
      options.mimeType,
      {
        sourceUrl: options.sourceUrl,
        fileName: options.fileName,
      }
    );

    if (!document.content || document.content.trim().length === 0) {
      throw new Error("No content could be extracted from the document");
    }

    // Stage 2: Chunk content
    onProgress?.({
      stage: "chunking",
      progress: 30,
      currentStep: "Splitting content into chunks",
    });

    let chunks = chunkDocument(document, options.chunkingOptions);

    // Merge very small chunks
    chunks = mergeSmallChunks(chunks, 100);

    if (chunks.length === 0) {
      throw new Error("No chunks could be generated from the document");
    }

    // Stage 3: Store chunks in database
    onProgress?.({
      stage: "chunking",
      progress: 40,
      currentStep: `Storing ${chunks.length} chunks`,
    });

    const supabase = await createClient();

    // Clear existing chunks for this material
    await supabase.from("document_chunks").delete().eq("material_id", materialId);

    // Insert new chunks
    const chunkRecords = chunks.map((chunk) => ({
      id: chunk.id,
      material_id: materialId,
      user_id: userId,
      content: chunk.content,
      chunk_index: chunk.chunkIndex,
      start_char: chunk.startChar,
      end_char: chunk.endChar,
      token_count: chunk.tokenCount,
      section_title: chunk.sectionTitle,
      page_number: chunk.pageNumber,
      embedding_status: "pending",
    }));

    const { error: insertError } = await supabase
      .from("document_chunks")
      .insert(chunkRecords);

    if (insertError) {
      throw new Error(`Failed to store chunks: ${insertError.message}`);
    }

    // Stage 4: Generate embeddings
    onProgress?.({
      stage: "embedding",
      progress: 50,
      currentStep: "Generating embeddings",
      totalSteps: chunks.length,
    });

    const texts = chunks.map((c) => c.content);
    const { embeddings, model, totalTokensUsed } = await generateEmbeddingsBatch(
      texts,
      options.embeddingOptions
    );

    // Stage 5: Store embeddings
    onProgress?.({
      stage: "indexing",
      progress: 80,
      currentStep: "Storing embeddings and building index",
    });

    // Clear existing embeddings
    await supabase.from("embeddings").delete().eq("material_id", materialId);

    // Insert embeddings in batches
    const batchSize = 50;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const embeddingBatch = embeddings.slice(i, i + batchSize);

      const embeddingRecords = batch.map((chunk, j) => ({
        chunk_id: chunk.id,
        user_id: userId,
        material_id: materialId,
        embedding: `[${embeddingBatch[j].join(",")}]`,
        model,
      }));

      const { error: embeddingError } = await supabase
        .from("embeddings")
        .insert(embeddingRecords);

      if (embeddingError) {
        console.error(`Failed to store embeddings batch ${i}:`, embeddingError);
      }

      // Update progress
      onProgress?.({
        stage: "indexing",
        progress: 80 + Math.round((i / chunks.length) * 15),
        currentStep: `Indexing embeddings (${Math.min(i + batchSize, chunks.length)}/${chunks.length})`,
      });
    }

    // Update chunk statuses to completed
    await supabase
      .from("document_chunks")
      .update({ embedding_status: "completed" })
      .eq("material_id", materialId);

    // Update material metadata
    await supabase
      .from("study_materials")
      .update({
        title: document.metadata.title || options.fileName || "Untitled",
        word_count: document.metadata.wordCount,
        processing_status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", materialId);

    // Stage 6: Complete
    onProgress?.({
      stage: "complete",
      progress: 100,
      currentStep: "Processing complete",
    });

    const processingTimeMs = Date.now() - startTime;

    // Log token usage
    await logTokenUsage(
      supabase,
      userId,
      materialId,
      "embedding",
      totalTokensUsed,
      model
    );

    return {
      success: true,
      documentId: materialId,
      chunkCount: chunks.length,
      embeddingCount: embeddings.length,
      processingTimeMs,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    onProgress?.({
      stage: "error",
      progress: 0,
      error: errorMessage,
    });

    // Update material status to failed
    const supabase = await createClient();
    await supabase
      .from("study_materials")
      .update({
        processing_status: "failed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", materialId);

    return {
      success: false,
      documentId: materialId,
      chunkCount: 0,
      embeddingCount: 0,
      processingTimeMs: Date.now() - startTime,
      error: errorMessage,
    };
  }
}

/**
 * Process a URL document
 */
export async function processURL(
  url: string,
  options: Omit<ProcessDocumentOptions, "fileName" | "mimeType">
): Promise<ProcessingResult> {
  return processDocument(url, {
    ...options,
    sourceUrl: url,
  });
}

/**
 * Reprocess an existing document (re-chunk and re-embed)
 */
export async function reprocessDocument(
  materialId: string,
  userId: string,
  options?: {
    chunkingOptions?: ChunkingOptions;
    embeddingOptions?: EmbeddingOptions;
    onProgress?: (progress: ProcessingProgress) => void;
  }
): Promise<ProcessingResult> {
  const supabase = await createClient();

  // Get existing content
  const { data: material, error } = await supabase
    .from("study_materials")
    .select("content, title, source_type")
    .eq("id", materialId)
    .eq("user_id", userId)
    .single();

  if (error || !material) {
    throw new Error("Material not found or access denied");
  }

  if (!material.content) {
    throw new Error("Material has no content to reprocess");
  }

  return processDocument(material.content, {
    materialId,
    userId,
    ...options,
  });
}

/**
 * Get processing status for a document
 */
export async function getProcessingStatus(
  materialId: string,
  userId: string
): Promise<{
  status: string;
  chunkCount: number;
  embeddedCount: number;
  pendingCount: number;
}> {
  const supabase = await createClient();

  const { data: chunks, error } = await supabase
    .from("document_chunks")
    .select("embedding_status")
    .eq("material_id", materialId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to get status: ${error.message}`);
  }

  const chunkCount = chunks?.length || 0;
  const embeddedCount = chunks?.filter((c) => c.embedding_status === "completed").length || 0;
  const pendingCount = chunks?.filter((c) => c.embedding_status === "pending").length || 0;

  let status = "unknown";
  if (chunkCount === 0) {
    status = "not_processed";
  } else if (pendingCount > 0) {
    status = "processing";
  } else if (embeddedCount === chunkCount) {
    status = "completed";
  } else {
    status = "partial";
  }

  return {
    status,
    chunkCount,
    embeddedCount,
    pendingCount,
  };
}

/**
 * Delete all RAG data for a material
 */
export async function deleteRAGData(materialId: string, userId: string): Promise<void> {
  const supabase = await createClient();

  // Embeddings will cascade from chunks
  await supabase
    .from("document_chunks")
    .delete()
    .eq("material_id", materialId)
    .eq("user_id", userId);

  // Delete chat sessions
  await supabase
    .from("rag_chat_sessions")
    .delete()
    .eq("material_id", materialId)
    .eq("user_id", userId);
}

/**
 * Log token usage for billing/analytics
 */
async function logTokenUsage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  materialId: string,
  operation: string,
  tokensUsed: number,
  model: string
): Promise<void> {
  try {
    await supabase.from("token_usage").insert({
      user_id: userId,
      material_id: materialId,
      operation,
      tokens_used: tokensUsed,
      model,
    });
  } catch (error) {
    console.error("Failed to log token usage:", error);
  }
}
