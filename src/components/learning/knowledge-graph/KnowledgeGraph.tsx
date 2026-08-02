"use client";

/**
 * Knowledge Graph Visualization Component
 * Interactive force-directed graph of concepts and relationships
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  RefreshCw,
  X,
  BookOpen,
  Lightbulb,
  Calculator,
  Layers,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// Dynamic import for force graph (client-only)
const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  ),
});

interface GraphNode {
  id: string;
  name: string;
  type: "concept" | "definition" | "formula" | "topic";
  mastery: number;
  importance: number;
  color?: string;
  size?: number;
}

interface GraphLink {
  source: string;
  target: string;
  relationship: string;
  strength: number;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

interface KnowledgeGraphProps {
  materialId?: string;
  onNodeSelect?: (node: GraphNode) => void;
}

const NODE_COLORS: Record<string, string> = {
  concept: "#A855F7",
  definition: "#06B6D4",
  formula: "#F59E0B",
  topic: "#10B981",
};

const NODE_ICONS: Record<string, typeof BookOpen> = {
  concept: Lightbulb,
  definition: BookOpen,
  formula: Calculator,
  topic: Layers,
};

export function KnowledgeGraph({ materialId, onNodeSelect }: KnowledgeGraphProps) {
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [zoom, setZoom] = useState(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const graphRef = useRef<any>(null);

  const loadGraph = useCallback(async () => {
    try {
      setLoading(true);
      const url = materialId
        ? `/api/learning/graph?materialId=${materialId}`
        : "/api/learning/graph";

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setGraphData(data.graph || { nodes: [], links: [] });
      }
    } finally {
      setLoading(false);
    }
  }, [materialId]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  const generateGraph = async () => {
    if (!materialId) return;

    try {
      setGenerating(true);
      const response = await fetch("/api/learning/graph", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId }),
      });

      if (response.ok) {
        await loadGraph();
      }
    } catch (error) {
      console.error("Failed to generate graph:", error);
    } finally {
      setGenerating(false);
    }
  };

  const handleNodeClick = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (node: any) => {
      const graphNode = node as GraphNode;
      setSelectedNode(graphNode);
      onNodeSelect?.(graphNode);

      // Center on clicked node (x, y added by force-graph at runtime)
      if (graphRef.current && node.x !== undefined && node.y !== undefined) {
        graphRef.current.centerAt(node.x, node.y, 500);
        graphRef.current.zoom(2, 500);
      }
    },
    [onNodeSelect]
  );

  const handleZoomIn = () => {
    if (graphRef.current) {
      const newZoom = Math.min(zoom * 1.5, 10);
      graphRef.current.zoom(newZoom, 300);
      setZoom(newZoom);
    }
  };

  const handleZoomOut = () => {
    if (graphRef.current) {
      const newZoom = Math.max(zoom / 1.5, 0.1);
      graphRef.current.zoom(newZoom, 300);
      setZoom(newZoom);
    }
  };

  const handleFitView = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400, 50);
    }
  };

  const nodeCanvasObject = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const label = node.name;
      const fontSize = 12 / globalScale;
      const nodeSize = (node.size || 8) / globalScale;
      const isSelected = selectedNode?.id === node.id;

      // Draw node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeSize, 0, 2 * Math.PI);
      ctx.fillStyle = node.color || NODE_COLORS[node.type] || "#6B7280";

      // Add glow for selected node
      if (isSelected) {
        ctx.shadowColor = node.color || "#A855F7";
        ctx.shadowBlur = 15;
      }

      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw mastery ring
      if (node.mastery > 0) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, nodeSize + 2, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * node.mastery);
        ctx.strokeStyle = "#10B981";
        ctx.lineWidth = 2 / globalScale;
        ctx.stroke();
      }

      // Draw label
      ctx.font = `${fontSize}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = isSelected ? "#fff" : "#374151";
      ctx.fillText(label, node.x, node.y + nodeSize + 4);
    },
    [selectedNode]
  );

  const linkCanvasObject = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const start = link.source;
      const end = link.target;

      // Draw link line
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = `rgba(107, 114, 128, ${link.strength || 0.5})`;
      ctx.lineWidth = 1 / globalScale;
      ctx.stroke();
    },
    []
  );

  if (loading) {
    return (
      <Card className="h-[500px]">
        <CardContent className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <Card className="h-[500px]">
        <CardContent className="flex flex-col items-center justify-center h-full gap-4">
          <Layers className="w-16 h-16 text-gray-300 dark:text-gray-600" />
          <div className="text-center">
            <h3 className="font-medium text-gray-900 dark:text-white">
              No Knowledge Graph Yet
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {materialId
                ? "Generate a knowledge graph from this material"
                : "Select a material to view its knowledge graph"}
            </p>
          </div>
          {materialId && (
            <button
              onClick={generateGraph}
              disabled={generating}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {generating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Generate Graph
                </>
              )}
            </button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[500px] relative overflow-hidden">
      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <button
          onClick={handleZoomIn}
          className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow hover:bg-gray-50 dark:hover:bg-gray-700"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow hover:bg-gray-50 dark:hover:bg-gray-700"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitView}
          className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow hover:bg-gray-50 dark:hover:bg-gray-700"
          title="Fit View"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        {materialId && (
          <button
            onClick={generateGraph}
            disabled={generating}
            className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
            title="Regenerate"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? "animate-spin" : ""}`} />
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-white dark:bg-gray-800 rounded-lg shadow p-3">
        <p className="text-xs font-medium text-gray-500 mb-2">Node Types</p>
        <div className="space-y-1">
          {Object.entries(NODE_COLORS).map(([type, color]) => {
            const Icon = NODE_ICONS[type] || Layers;
            return (
              <div key={type} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <Icon className="w-3 h-3 text-gray-400" />
                <span className="capitalize text-gray-600 dark:text-gray-300">
                  {type}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Graph */}
      <ForceGraph2D
        ref={graphRef}
        graphData={graphData}
        nodeLabel="name"
        nodeCanvasObject={nodeCanvasObject}
        linkCanvasObject={linkCanvasObject}
        onNodeClick={handleNodeClick}
        nodeRelSize={6}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={1}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
        warmupTicks={50}
        cooldownTicks={100}
        backgroundColor="transparent"
      />

      {/* Node Details Panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute top-4 left-4 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden z-20"
          >
            <div
              className="h-2"
              style={{ backgroundColor: selectedNode.color || NODE_COLORS[selectedNode.type] }}
            />
            <div className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: `${selectedNode.color || NODE_COLORS[selectedNode.type]}20`,
                      color: selectedNode.color || NODE_COLORS[selectedNode.type],
                    }}
                  >
                    {selectedNode.type}
                  </span>
                  <h3 className="font-medium text-gray-900 dark:text-white mt-2">
                    {selectedNode.name}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Mastery Level</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 transition-all"
                        style={{ width: `${selectedNode.mastery * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {Math.round(selectedNode.mastery * 100)}%
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">Importance</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{ width: `${selectedNode.importance * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {Math.round(selectedNode.importance * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
