import { createClient } from "@/lib/supabase/client";
import type { StudyMaterial, InsertTables, UpdateTables } from "@/types/database";

export async function getStudyMaterials(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    orderBy?: "created_at" | "title";
    order?: "asc" | "desc";
  }
): Promise<StudyMaterial[]> {
  const supabase = createClient();
  const { limit = 10, offset = 0, orderBy = "created_at", order = "desc" } = options || {};

  const { data, error } = await supabase
    .from("study_materials")
    .select("*")
    .eq("user_id", userId)
    .order(orderBy, { ascending: order === "asc" })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as StudyMaterial[];
}

export async function getStudyMaterial(id: string): Promise<StudyMaterial | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("study_materials")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data as StudyMaterial;
}

export async function createStudyMaterial(
  material: InsertTables<"study_materials">
): Promise<StudyMaterial> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("study_materials")
    .insert(material as Record<string, unknown>)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as StudyMaterial;
}

export async function updateStudyMaterial(
  id: string,
  updates: UpdateTables<"study_materials">
): Promise<StudyMaterial> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("study_materials")
    .update(updates as Record<string, unknown>)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as StudyMaterial;
}

export async function deleteStudyMaterial(id: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase
    .from("study_materials")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function getStudyMaterialsCount(userId: string): Promise<number> {
  const supabase = createClient();

  const { count, error } = await supabase
    .from("study_materials")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  return count || 0;
}
