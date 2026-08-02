/**
 * Knowledge Graph Generator
 * Extracts nodes and edges from document content and extracted knowledge
 */

import { createClient } from "@/lib/supabase/server";
import OpenAI from "openai";
import type {
  KnowledgeNode,
  KnowledgeEdge,
  KnowledgeGraph,
  KnowledgeNodeType,
  KnowledgeRelationship,
} from "../types";

function getOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

interface ExtractedKnowledge {
  concepts: Array<{ name: string; description?: string }>;
  definitions: Array<{ term: string; definition: string }>;
  formulas: Array<{ name: string; formula: string; description?: string }>;
  keywords: string[];
  prerequisites: string[];
}

/**
 * Generate a knowledge graph from a material's extracted knowledge
 */
export async function generateGraphFromMaterial(
  materialId: string,
  userId: string
): Promise<KnowledgeGraph> {
  const supabase = await createClient();

  // Fetch extracted knowledge for the material
  const { data: extracted } = await supabase
    .from("extracted_knowledge")
    .select("*")
    .eq("material_id", materialId)
    .eq("user_id", userId)
    .single();

  if (!extracted) {
    // Generate knowledge first using AI if not exists
    return await generateGraphWithAI(materialId, userId);
  }

  // Convert extracted knowledge to graph
  const nodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const now = new Date().toISOString();

  // Process concepts
  const concepts = (extracted.concepts as ExtractedKnowledge["concepts"]) || [];
  for (const concept of concepts) {
    nodes.push({
      id: crypto.randomUUID(),
      materialId,
      userId,
      type: "concept",
      name: concept.name,
      description: concept.description,
      importanceScore: 0.7,
      masteryLevel: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Process definitions
  const definitions =
    (extracted.definitions as ExtractedKnowledge["definitions"]) || [];
  for (const def of definitions) {
    nodes.push({
      id: crypto.randomUUID(),
      materialId,
      userId,
      type: "definition",
      name: def.term,
      description: def.definition,
      importanceScore: 0.6,
      masteryLevel: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Process formulas
  const formulas =
    (extracted.formulas as ExtractedKnowledge["formulas"]) || [];
  for (const formula of formulas) {
    nodes.push({
      id: crypto.randomUUID(),
      materialId,
      userId,
      type: "formula",
      name: formula.name,
      description: formula.description || formula.formula,
      importanceScore: 0.8,
      masteryLevel: 0,
      metadata: { formula: formula.formula },
      createdAt: now,
      updatedAt: now,
    });
  }

  // Generate edges using AI
  if (nodes.length > 1) {
    const generatedEdges = await generateEdgesWithAI(nodes, userId);
    edges.push(...generatedEdges);
  }

  // Save to database
  await saveGraph(supabase, nodes, edges);

  return { nodes, edges, materialId };
}

/**
 * Generate knowledge graph using AI when no extracted knowledge exists
 */
async function generateGraphWithAI(
  materialId: string,
  userId: string
): Promise<KnowledgeGraph> {
  const supabase = await createClient();

  // Fetch material content or chunks
  const { data: chunks } = await supabase
    .from("document_chunks")
    .select("content")
    .eq("material_id", materialId)
    .eq("user_id", userId)
    .order("chunk_index")
    .limit(10);

  if (!chunks || chunks.length === 0) {
    return { nodes: [], edges: [], materialId };
  }

  const content = chunks.map((c) => c.content).join("\n\n");
  const client = getOpenAIClient();

  const prompt = `Analyze the following educational content and extract a knowledge graph.

Content:
${content.substring(0, 8000)}

Return a JSON object with:
1. "nodes": Array of knowledge nodes, each with:
   - "type": One of "concept", "definition", "formula", "topic"
   - "name": Short name (max 50 chars)
   - "description": Brief description (max 200 chars)
   - "importance": Number 0-1 (how central/important this concept is)

2. "edges": Array of relationships, each with:
   - "source": Index of source node in nodes array
   - "target": Index of target node in nodes array
   - "relationship": One of "prerequisite", "related", "depends_on", "part_of"
   - "strength": Number 0-1

Extract 5-15 nodes and appropriate edges. Focus on the most important concepts.
Return ONLY valid JSON, no markdown.`;

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0]?.message?.content || "{}");
  const now = new Date().toISOString();

  const nodes: KnowledgeNode[] = (result.nodes || []).map(
    (n: {
      type: KnowledgeNodeType;
      name: string;
      description?: string;
      importance?: number;
    }) => ({
      id: crypto.randomUUID(),
      materialId,
      userId,
      type: n.type,
      name: n.name,
      description: n.description,
      importanceScore: n.importance || 0.5,
      masteryLevel: 0,
      createdAt: now,
      updatedAt: now,
    })
  );

  const edges: KnowledgeEdge[] = (result.edges || [])
    .filter(
      (e: { source: number; target: number }) =>
        e.source >= 0 &&
        e.source < nodes.length &&
        e.target >= 0 &&
        e.target < nodes.length
    )
    .map(
      (e: {
        source: number;
        target: number;
        relationship: KnowledgeRelationship;
        strength?: number;
      }) => ({
        id: crypto.randomUUID(),
        userId,
        sourceNodeId: nodes[e.source].id,
        targetNodeId: nodes[e.target].id,
        relationship: e.relationship,
        strength: e.strength || 0.5,
        createdAt: now,
      })
    );

  // Save to database
  await saveGraph(supabase, nodes, edges);

  return { nodes, edges, materialId };
}

/**
 * Generate edges between existing nodes using AI
 */
async function generateEdgesWithAI(
  nodes: KnowledgeNode[],
  userId: string
): Promise<KnowledgeEdge[]> {
  if (nodes.length < 2) return [];

  const client = getOpenAIClient();

  const nodeList = nodes
    .map((n, i) => `${i}. ${n.name} (${n.type}): ${n.description || ""}`)
    .join("\n");

  const prompt = `Given these knowledge nodes from an educational document:

${nodeList}

Identify relationships between them. Return a JSON object with:
"edges": Array of relationships, each with:
- "source": Index of source node
- "target": Index of target node
- "relationship": One of "prerequisite" (source must be learned before target), "related" (similar concepts), "depends_on" (target uses source), "part_of" (source is component of target)
- "strength": Number 0-1 (how strong the connection is)

Only include meaningful relationships. Return ONLY valid JSON, no markdown.`;

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0]?.message?.content || "{}");
  const now = new Date().toISOString();

  return (result.edges || [])
    .filter(
      (e: { source: number; target: number }) =>
        e.source >= 0 &&
        e.source < nodes.length &&
        e.target >= 0 &&
        e.target < nodes.length
    )
    .map(
      (e: {
        source: number;
        target: number;
        relationship: KnowledgeRelationship;
        strength?: number;
      }) => ({
        id: crypto.randomUUID(),
        userId,
        sourceNodeId: nodes[e.source].id,
        targetNodeId: nodes[e.target].id,
        relationship: e.relationship,
        strength: e.strength || 0.5,
        createdAt: now,
      })
    );
}

/**
 * Save graph to database
 */
async function saveGraph(
  supabase: Awaited<ReturnType<typeof createClient>>,
  nodes: KnowledgeNode[],
  edges: KnowledgeEdge[]
): Promise<void> {
  if (nodes.length > 0) {
    await supabase.from("knowledge_nodes").insert(
      nodes.map((n) => ({
        id: n.id,
        material_id: n.materialId,
        user_id: n.userId,
        type: n.type,
        name: n.name,
        description: n.description,
        importance_score: n.importanceScore,
        mastery_level: n.masteryLevel,
        metadata: n.metadata || {},
      }))
    );
  }

  if (edges.length > 0) {
    await supabase.from("knowledge_edges").insert(
      edges.map((e) => ({
        id: e.id,
        user_id: e.userId,
        source_node_id: e.sourceNodeId,
        target_node_id: e.targetNodeId,
        relationship: e.relationship,
        strength: e.strength,
      }))
    );
  }
}

/**
 * Get existing knowledge graph for a user
 */
export async function getGraph(
  userId: string,
  materialId?: string
): Promise<KnowledgeGraph> {
  const supabase = await createClient();

  let nodesQuery = supabase
    .from("knowledge_nodes")
    .select("*")
    .eq("user_id", userId);

  if (materialId) {
    nodesQuery = nodesQuery.eq("material_id", materialId);
  }

  const { data: nodesData } = await nodesQuery;

  const nodes: KnowledgeNode[] = (nodesData || []).map((n) => ({
    id: n.id,
    materialId: n.material_id,
    userId: n.user_id,
    type: n.type as KnowledgeNodeType,
    name: n.name,
    description: n.description,
    importanceScore: parseFloat(n.importance_score),
    masteryLevel: parseFloat(n.mastery_level),
    metadata: n.metadata,
    createdAt: n.created_at,
    updatedAt: n.updated_at,
  }));

  const nodeIds = nodes.map((n) => n.id);

  const { data: edgesData } = await supabase
    .from("knowledge_edges")
    .select("*")
    .eq("user_id", userId)
    .in("source_node_id", nodeIds);

  const edges: KnowledgeEdge[] = (edgesData || []).map((e) => ({
    id: e.id,
    userId: e.user_id,
    sourceNodeId: e.source_node_id,
    targetNodeId: e.target_node_id,
    relationship: e.relationship as KnowledgeRelationship,
    strength: parseFloat(e.strength),
    createdAt: e.created_at,
  }));

  return { nodes, edges, materialId };
}

/**
 * Update node mastery level
 */
export async function updateNodeMastery(
  nodeId: string,
  userId: string,
  masteryLevel: number
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from("knowledge_nodes")
    .update({
      mastery_level: Math.max(0, Math.min(1, masteryLevel)),
      updated_at: new Date().toISOString(),
    })
    .eq("id", nodeId)
    .eq("user_id", userId);
}
