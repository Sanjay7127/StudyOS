/**
 * Knowledge Graph API
 * GET: Retrieve knowledge graph for user/material
 * POST: Generate knowledge graph from material
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  getGraph,
  generateGraphFromMaterial,
  updateNodeMastery,
} from "@/lib/learning";
import type { GraphData, GraphNode, GraphLink } from "@/lib/learning/types";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, notFoundResponse, internalErrorResponse } from "@/lib/validations/middleware";
import { uuidSchema } from "@/lib/validations/schemas/common";
import { graphQuerySchema, generateGraphSchema, updateNodeSchema } from "@/lib/validations/schemas/learning";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET: Get knowledge graph
 */
export async function GET(request: NextRequest) {
  const graphLogger = logger.child({ route: 'graph', method: 'GET' });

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
    const validation = validateQuery(request, graphQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { materialId } = validation.data;

    const graph = await getGraph(user.id, materialId || undefined);

    // Transform to visualization format
    const graphData: GraphData = {
      nodes: graph.nodes.map((node) => ({
        id: node.id,
        name: node.name,
        type: node.type,
        mastery: node.masteryLevel,
        importance: node.importanceScore,
        color: getNodeColor(node.type),
        size: 5 + node.importanceScore * 10,
      })),
      links: graph.edges.map((edge) => ({
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        relationship: edge.relationship,
        strength: edge.strength,
      })),
    };

    return NextResponse.json({
      graph: graphData,
      raw: graph,
      totalNodes: graph.nodes.length,
      totalEdges: graph.edges.length,
    });
  } catch (error) {
    graphLogger.error('Get graph error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get graph');
  }
}

/**
 * POST: Generate knowledge graph
 */
export async function POST(request: NextRequest) {
  const graphLogger = logger.child({ route: 'graph', method: 'POST' });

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
    const validation = await validateBody(request, generateGraphSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { materialId } = validation.data;

    // Verify user owns the material
    const { data: material } = await supabase
      .from("study_materials")
      .select("id")
      .eq("id", materialId)
      .eq("user_id", user.id)
      .single();

    if (!material) {
      return notFoundResponse('Material');
    }

    const graph = await generateGraphFromMaterial(materialId, user.id);

    graphLogger.info('Graph generated', { materialId, nodesCreated: graph.nodes.length });

    return NextResponse.json({
      success: true,
      nodesCreated: graph.nodes.length,
      edgesCreated: graph.edges.length,
      graph,
    });
  } catch (error) {
    graphLogger.error('Generate graph error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to generate graph');
  }
}

/**
 * PATCH: Update node mastery
 */
export async function PATCH(request: NextRequest) {
  const graphLogger = logger.child({ route: 'graph', method: 'PATCH' });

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
    const validation = await validateBody(request, updateNodeSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { nodeId, masteryLevel } = validation.data;

    if (masteryLevel === undefined) {
      return NextResponse.json(
        { error: "masteryLevel is required" },
        { status: 400 }
      );
    }

    await updateNodeMastery(nodeId, user.id, masteryLevel);

    return NextResponse.json({ success: true });
  } catch (error) {
    graphLogger.error('Update mastery error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to update mastery');
  }
}

function getNodeColor(type: string): string {
  const colors: Record<string, string> = {
    concept: "#A855F7",    // Purple
    definition: "#06B6D4", // Cyan
    formula: "#F59E0B",    // Amber
    topic: "#10B981",      // Emerald
  };
  return colors[type] || "#6B7280";
}
