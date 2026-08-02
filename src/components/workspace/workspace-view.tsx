"use client";

/**
 * Workspace View Component
 * Main workspace with tabs for upload, chat, flashcards, quiz, analytics, graph, and planner
 */

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  MessageSquare,
  BookOpen,
  HelpCircle,
  FileText,
  ChevronLeft,
  Settings,
  Trash2,
  RefreshCw,
  BarChart3,
  GitBranch,
  Calendar,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { UploadPanel } from "./upload-panel";
import { RAGChat } from "./rag-chat";
import {
  AnalyticsDashboard,
  KnowledgeGraph,
  FlashcardReview,
  StudyPlanner,
  RecommendationPanel,
  WeaknessReportPanel,
} from "@/components/learning";

interface Material {
  id: string;
  title: string;
  sourceType: string;
  wordCount?: number;
  processingStatus: string;
  createdAt: string;
}

interface WorkspaceViewProps {
  initialMaterialId?: string;
}

type Tab = "upload" | "chat" | "flashcards" | "quiz" | "summary" | "graph" | "analytics" | "planner" | "recommendations" | "weaknesses";

export function WorkspaceView({ initialMaterialId }: WorkspaceViewProps) {
  const [activeTab, setActiveTab] = useState<Tab>(
    initialMaterialId ? "chat" : "upload"
  );
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(true);

  const loadMaterials = useCallback(async () => {
    try {
      const response = await fetch("/api/materials");
      if (response.ok) {
        const data = await response.json();
        setMaterials(
          data.materials?.map((m: Record<string, unknown>) => ({
            id: m.id,
            title: m.title,
            sourceType: m.source_type,
            wordCount: m.word_count,
            processingStatus: m.processing_status,
            createdAt: m.created_at,
          })) || []
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  useEffect(() => {
    if (initialMaterialId && materials.length > 0) {
      const material = materials.find((m) => m.id === initialMaterialId);
      if (material) {
        setSelectedMaterial(material);
      }
    }
  }, [initialMaterialId, materials]);

  const handleUploadComplete = async (materialId: string) => {
    await loadMaterials();
    const material = materials.find((m) => m.id === materialId);
    if (material) {
      setSelectedMaterial(material);
      setActiveTab("chat");
    }
  };

  const handleSelectMaterial = (material: Material) => {
    setSelectedMaterial(material);
    setActiveTab("chat");
  };

  const handleDeleteMaterial = async (materialId: string) => {
    if (!confirm("Are you sure you want to delete this material?")) return;

    try {
      await fetch(`/api/materials?id=${materialId}`, { method: "DELETE" });
      setMaterials((prev) => prev.filter((m) => m.id !== materialId));
      if (selectedMaterial?.id === materialId) {
        setSelectedMaterial(null);
        setActiveTab("upload");
      }
    } catch (error) {
      console.error("Failed to delete material:", error);
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode; requiresMaterial: boolean }[] = [
    { id: "upload", label: "Upload", icon: <Upload className="w-4 h-4" />, requiresMaterial: false },
    { id: "chat", label: "Chat", icon: <MessageSquare className="w-4 h-4" />, requiresMaterial: true },
    { id: "flashcards", label: "Flashcards", icon: <BookOpen className="w-4 h-4" />, requiresMaterial: false },
    { id: "quiz", label: "Quiz", icon: <HelpCircle className="w-4 h-4" />, requiresMaterial: true },
    { id: "summary", label: "Summary", icon: <FileText className="w-4 h-4" />, requiresMaterial: true },
    { id: "graph", label: "Graph", icon: <GitBranch className="w-4 h-4" />, requiresMaterial: false },
    { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" />, requiresMaterial: false },
    { id: "planner", label: "Planner", icon: <Calendar className="w-4 h-4" />, requiresMaterial: false },
    { id: "recommendations", label: "AI Tips", icon: <Sparkles className="w-4 h-4" />, requiresMaterial: false },
    { id: "weaknesses", label: "Gaps", icon: <AlertTriangle className="w-4 h-4" />, requiresMaterial: false },
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 overflow-hidden"
          >
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Materials
                </h2>
                <button
                  onClick={() => setShowSidebar(false)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-500" />
                </button>
              </div>

              {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-gray-400 animate-spin" />
                </div>
              ) : materials.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <FileText className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-2" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No materials yet
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    Upload a document to get started
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2">
                  {materials.map((material) => (
                    <div
                      key={material.id}
                      onClick={() => handleSelectMaterial(material)}
                      className={`
                        group p-3 rounded-lg cursor-pointer transition-colors
                        ${
                          selectedMaterial?.id === material.id
                            ? "bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800"
                            : "hover:bg-gray-100 dark:hover:bg-gray-800 border border-transparent"
                        }
                      `}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                            {material.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {material.sourceType} • {material.wordCount || 0} words
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                            {new Date(material.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteMaterial(material.id);
                          }}
                          className="p-1 opacity-0 group-hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        </button>
                      </div>

                      {material.processingStatus === "processing" && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Processing...
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab Bar */}
        <div className="flex items-center border-b border-gray-200 dark:border-gray-700 px-4">
          {!showSidebar && (
            <button
              onClick={() => setShowSidebar(true)}
              className="p-2 mr-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
            >
              <FileText className="w-4 h-4 text-gray-500" />
            </button>
          )}

          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                disabled={tab.requiresMaterial && !selectedMaterial}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium
                  border-b-2 transition-colors
                  ${
                    activeTab === tab.id
                      ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                      : "text-gray-600 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-white"
                  }
                  ${tab.requiresMaterial && !selectedMaterial ? "opacity-50 cursor-not-allowed" : ""}
                `}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {selectedMaterial && (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {selectedMaterial.title}
            </div>
          )}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === "upload" && (
              <motion.div
                key="upload"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full p-6 overflow-y-auto"
              >
                <div className="max-w-2xl mx-auto">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Upload Study Material
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Upload documents or add URLs to start learning with AI assistance.
                  </p>
                  <UploadPanel
                    onUploadComplete={handleUploadComplete}
                    onError={(error) => console.error(error)}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === "chat" && selectedMaterial && (
              <motion.div
                key="chat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <RAGChat
                  materialId={selectedMaterial.id}
                  materialTitle={selectedMaterial.title}
                />
              </motion.div>
            )}

            {activeTab === "flashcards" && (
              <motion.div
                key="flashcards"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full p-6 overflow-y-auto"
              >
                <div className="max-w-2xl mx-auto">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Flashcard Review
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Review flashcards with spaced repetition (SM-2 algorithm).
                  </p>
                  <FlashcardReview
                    materialId={selectedMaterial?.id}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === "quiz" && selectedMaterial && (
              <motion.div
                key="quiz"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex items-center justify-center"
              >
                <div className="text-center">
                  <HelpCircle className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Quiz
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Test your knowledge with AI-generated quizzes.
                  </p>
                </div>
              </motion.div>
            )}

            {activeTab === "summary" && selectedMaterial && (
              <motion.div
                key="summary"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex items-center justify-center"
              >
                <div className="text-center">
                  <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Summary
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    View AI-generated summary of your material.
                  </p>
                </div>
              </motion.div>
            )}

            {activeTab === "graph" && (
              <motion.div
                key="graph"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full p-6 overflow-y-auto"
              >
                <div className="max-w-4xl mx-auto">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Knowledge Graph
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Visualize concepts and their relationships from your materials.
                  </p>
                  <KnowledgeGraph materialId={selectedMaterial?.id} />
                </div>
              </motion.div>
            )}

            {activeTab === "analytics" && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full overflow-y-auto"
              >
                <AnalyticsDashboard />
              </motion.div>
            )}

            {activeTab === "planner" && (
              <motion.div
                key="planner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full overflow-y-auto"
              >
                <StudyPlanner />
              </motion.div>
            )}

            {activeTab === "recommendations" && (
              <motion.div
                key="recommendations"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full overflow-y-auto"
              >
                <RecommendationPanel />
              </motion.div>
            )}

            {activeTab === "weaknesses" && (
              <motion.div
                key="weaknesses"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full overflow-y-auto"
              >
                <WeaknessReportPanel />
              </motion.div>
            )}

            {!selectedMaterial && (activeTab === "chat" || activeTab === "quiz" || activeTab === "summary") && (
              <motion.div
                key="no-material"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex items-center justify-center"
              >
                <div className="text-center">
                  <Upload className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No material selected
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-4">
                    Select a material from the sidebar or upload a new one.
                  </p>
                  <button
                    onClick={() => setActiveTab("upload")}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                  >
                    Upload Material
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
