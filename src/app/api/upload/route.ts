/**
 * Document Upload API Route
 * Handles file uploads and URL processing for RAG
 */

import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { processDocument, processURL, detectDocumentType } from "@/lib/rag";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, notFoundResponse, internalErrorResponse, rateLimitedResponse, withRateLimitHeaders } from "@/lib/validations/middleware";
import { uuidSchema } from "@/lib/validations/schemas/common";
import { urlUploadSchema, FILE_CONSTRAINTS } from "@/lib/validations/schemas/materials";
import { checkRateLimit, getRateLimitIdentifier, RATE_LIMITS, type RateLimitResult } from "@/lib/security/rate-limit";
import { validateFile } from "@/lib/security/file-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schema for GET
const uploadQuerySchema = z.object({
  materialId: uuidSchema,
});

/**
 * POST: Upload a file or process a URL
 */
export async function POST(request: NextRequest) {
  const uploadLogger = logger.child({ route: 'upload', method: 'POST' });

  try {
    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Rate limiting
    const rateLimitId = getRateLimitIdentifier(user.id, undefined, 'upload');
    const rateLimit = checkRateLimit(rateLimitId, RATE_LIMITS.upload);
    if (!rateLimit.success) {
      uploadLogger.warn('Rate limit exceeded', { userId: user.id });
      return rateLimitedResponse(Math.ceil((rateLimit.resetAt - Date.now()) / 1000), rateLimit);
    }

    const contentType = request.headers.get("content-type") || "";

    // Handle URL processing
    if (contentType.includes("application/json")) {
      return handleURLUpload(request, supabase, user.id, uploadLogger, rateLimit);
    }

    // Handle file upload
    if (contentType.includes("multipart/form-data")) {
      return handleFileUpload(request, supabase, user.id, uploadLogger, rateLimit);
    }

    return NextResponse.json(
      { error: "Unsupported content type" },
      { status: 400 }
    );
  } catch (error) {
    uploadLogger.error('Upload error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Upload failed');
  }
}

/**
 * Handle URL upload (website or YouTube)
 */
async function handleURLUpload(
  request: NextRequest,
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  uploadLogger: ReturnType<typeof logger.child>,
  rateLimitInfo: RateLimitResult
) {
  // Validate request body
  const validation = await validateBody(request, urlUploadSchema);
  if (!validation.success) {
    return validation.error;
  }

  const { url, title } = validation.data;

  // Detect document type
  const documentType = detectDocumentType(url);

  // Create material record
  const materialId = uuidv4();
  const { error: insertError } = await supabase.from("study_materials").insert({
    id: materialId,
    user_id: userId,
    title: title || url,
    source_type: documentType,
    source_url: url,
    processing_status: "processing",
  });

  if (insertError) {
    uploadLogger.error('Failed to create material', { error: insertError, userId, url });
    return internalErrorResponse(`Failed to create material: ${insertError.message}`);
  }

  // Process in background (non-blocking)
  processURL(url, {
    materialId,
    userId,
    sourceUrl: url,
  }).catch((error) => {
    uploadLogger.error('URL processing failed', { error, materialId, url });
  });

  uploadLogger.info('URL upload started', { materialId, userId, documentType });

  const jsonResponse = NextResponse.json({
    success: true,
    materialId,
    message: "Processing started",
    type: documentType,
  });

  return withRateLimitHeaders(jsonResponse, rateLimitInfo);
}

/**
 * Handle file upload
 */
async function handleFileUpload(
  request: NextRequest,
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  uploadLogger: ReturnType<typeof logger.child>,
  rateLimitInfo: RateLimitResult
) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const title = formData.get("title") as string | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  // Validate file using security utility (size, type, magic bytes)
  const fileValidation = await validateFile(file, {
    maxSize: FILE_CONSTRAINTS.maxSize,
    allowedMimeTypes: [...FILE_CONSTRAINTS.allowedMimeTypes],
    validateSignature: true,
  });

  if (!fileValidation.valid) {
    return NextResponse.json(
      { error: fileValidation.error },
      { status: 400 }
    );
  }

  // Read file content
  const buffer = Buffer.from(await file.arrayBuffer());

  // Detect document type
  const documentType = detectDocumentType(file.name);

  // Create material record
  const materialId = uuidv4();
  const { error: insertError } = await supabase.from("study_materials").insert({
    id: materialId,
    user_id: userId,
    title: title || file.name,
    source_type: documentType === "md" ? "text" : "file",
    file_name: file.name,
    file_size: file.size,
    mime_type: file.type,
    processing_status: "processing",
  });

  if (insertError) {
    uploadLogger.error('Failed to create material', { error: insertError, userId, fileName: file.name });
    return internalErrorResponse(`Failed to create material: ${insertError.message}`);
  }

  // Process document (non-blocking)
  processDocument(buffer, {
    materialId,
    userId,
    fileName: file.name,
    mimeType: file.type,
  }).catch((error) => {
    uploadLogger.error('Document processing failed', { error, materialId, fileName: file.name });
  });

  uploadLogger.info('File upload started', { materialId, userId, fileName: file.name, documentType });

  const jsonResponse = NextResponse.json({
    success: true,
    materialId,
    message: "Processing started",
    fileName: file.name,
    type: documentType,
  });

  return withRateLimitHeaders(jsonResponse, rateLimitInfo);
}

/**
 * GET: Check processing status
 */
export async function GET(request: NextRequest) {
  const uploadLogger = logger.child({ route: 'upload', method: 'GET' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate query parameters
    const validation = validateQuery(request, uploadQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { materialId } = validation.data;

    // Get material status
    const { data: material, error } = await supabase
      .from("study_materials")
      .select("processing_status, title, word_count, created_at")
      .eq("id", materialId)
      .eq("user_id", user.id)
      .single();

    if (error || !material) {
      return notFoundResponse('Material');
    }

    // Get chunk counts
    const { data: chunks } = await supabase
      .from("document_chunks")
      .select("embedding_status")
      .eq("material_id", materialId);

    const totalChunks = chunks?.length || 0;
    const completedChunks =
      chunks?.filter((c) => c.embedding_status === "completed").length || 0;

    return NextResponse.json({
      materialId,
      status: material.processing_status,
      title: material.title,
      wordCount: material.word_count,
      chunks: {
        total: totalChunks,
        completed: completedChunks,
        progress:
          totalChunks > 0 ? Math.round((completedChunks / totalChunks) * 100) : 0,
      },
      createdAt: material.created_at,
    });
  } catch (error) {
    uploadLogger.error('Status check error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Status check failed');
  }
}
