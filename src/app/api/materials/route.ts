/**
 * Materials API Route
 * CRUD operations for study materials
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { deleteRAGData } from "@/lib/rag";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, notFoundResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema } from "@/lib/validations/schemas/common";
import { updateMaterialSchema } from "@/lib/validations/schemas/materials";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Query schemas
const materialsQuerySchema = z.object({
  id: uuidSchema.optional(),
});

const deleteQuerySchema = z.object({
  id: uuidSchema,
});

/**
 * GET: List user's materials or get a specific material
 */
export async function GET(request: NextRequest) {
  const materialsLogger = logger.child({ route: 'materials', method: 'GET' });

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
    const validation = validateQuery(request, materialsQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { id: materialId } = validation.data;

    if (materialId) {
      // Get specific material
      const { data: material, error } = await supabase
        .from("study_materials")
        .select(
          `
          *,
          document_chunks (count),
          rag_chat_sessions (count)
        `
        )
        .eq("id", materialId)
        .eq("user_id", user.id)
        .single();

      if (error || !material) {
        return notFoundResponse('Material');
      }

      return NextResponse.json({ material });
    }

    // List all materials
    const { data: materials, error } = await supabase
      .from("study_materials")
      .select(
        `
        id,
        title,
        source_type,
        source_url,
        file_name,
        word_count,
        processing_status,
        created_at,
        updated_at
      `
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return NextResponse.json({ materials: materials || [] });
  } catch (error) {
    materialsLogger.error('Materials GET error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get materials');
  }
}

/**
 * PATCH: Update a material
 */
export async function PATCH(request: NextRequest) {
  const materialsLogger = logger.child({ route: 'materials', method: 'PATCH' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate request body
    const validation = await validateBody(request, updateMaterialSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { id, title } = validation.data;

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (title) {
      updates.title = title;
    }

    const { data: material, error } = await supabase
      .from("study_materials")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error || !material) {
      return notFoundResponse('Material');
    }

    return NextResponse.json({ material });
  } catch (error) {
    materialsLogger.error('Materials PATCH error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to update material');
  }
}

/**
 * DELETE: Delete a material and all associated data
 */
export async function DELETE(request: NextRequest) {
  const materialsLogger = logger.child({ route: 'materials', method: 'DELETE' });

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
    const validation = validateQuery(request, deleteQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { id: materialId } = validation.data;

    // Delete RAG data (chunks, embeddings, chat sessions)
    await deleteRAGData(materialId, user.id);

    // Delete the material (this will cascade to related tables)
    const { error } = await supabase
      .from("study_materials")
      .delete()
      .eq("id", materialId)
      .eq("user_id", user.id);

    if (error) {
      throw error;
    }

    materialsLogger.info('Material deleted', { materialId, userId: user.id });

    return NextResponse.json({ success: true });
  } catch (error) {
    materialsLogger.error('Materials DELETE error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to delete material');
  }
}
