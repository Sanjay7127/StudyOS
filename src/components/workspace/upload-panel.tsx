"use client";

/**
 * Upload Panel Component
 * Handles file uploads and URL processing with progress tracking
 */

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Link,
  FileText,
  File,
  Video,
  Globe,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface UploadPanelProps {
  onUploadComplete?: (materialId: string) => void;
  onError?: (error: string) => void;
}

interface UploadStatus {
  id: string;
  name: string;
  type: "file" | "url" | "youtube";
  status: "uploading" | "processing" | "completed" | "error";
  progress: number;
  error?: string;
  materialId?: string;
}

const ACCEPTED_FILE_TYPES = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "text/plain": [".txt"],
  "text/markdown": [".md"],
};

export function UploadPanel({ onUploadComplete, onError }: UploadPanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadStatus[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Define pollProcessingStatus first (used by handleFiles and handleUrlSubmit)
  const pollProcessingStatus = useCallback(async (uploadId: string, materialId: string) => {
    const maxAttempts = 60;
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const response = await fetch(`/api/upload?materialId=${materialId}`);
        const data = await response.json();

        if (data.status === "completed") {
          setUploads((prev) =>
            prev.map((u) =>
              u.id === uploadId
                ? { ...u, status: "completed", progress: 100 }
                : u
            )
          );
          onUploadComplete?.(materialId);
          return;
        }

        if (data.status === "failed") {
          throw new Error("Processing failed");
        }

        // Update progress
        const progress = data.chunks?.progress || 50;
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId
              ? { ...u, progress: Math.min(95, 50 + progress / 2) }
              : u
          )
        );

        await new Promise((resolve) => setTimeout(resolve, 2000));
        attempts++;
      } catch {
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId
              ? { ...u, status: "error", error: "Processing failed" }
              : u
          )
        );
        return;
      }
    }

    setUploads((prev) =>
      prev.map((u) =>
        u.id === uploadId
          ? { ...u, status: "error", error: "Processing timeout" }
          : u
      )
    );
  }, [onUploadComplete]);

  // Define handleFiles (used by handleDrop and handleFileSelect)
  const handleFiles = useCallback(async (files: File[]) => {
    for (const file of files) {
      const uploadId = crypto.randomUUID();
      const upload: UploadStatus = {
        id: uploadId,
        name: file.name,
        type: "file",
        status: "uploading",
        progress: 0,
      };

      setUploads((prev) => [...prev, upload]);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Upload failed");
        }

        const data = await response.json();

        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId
              ? {
                  ...u,
                  status: "processing",
                  progress: 50,
                  materialId: data.materialId,
                }
              : u
          )
        );

        // Poll for processing status
        await pollProcessingStatus(uploadId, data.materialId);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Upload failed";
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId ? { ...u, status: "error", error: errorMessage } : u
          )
        );
        onError?.(errorMessage);
      }
    }
  }, [pollProcessingStatus, onError]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      handleFiles(files);
    },
    [handleFiles]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      handleFiles(files);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [handleFiles]
  );

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!urlInput.trim()) return;

    const uploadId = crypto.randomUUID();
    const isYoutube =
      urlInput.includes("youtube.com") || urlInput.includes("youtu.be");
    const upload: UploadStatus = {
      id: uploadId,
      name: urlInput,
      type: isYoutube ? "youtube" : "url",
      status: "uploading",
      progress: 0,
    };

    setUploads((prev) => [...prev, upload]);
    setUrlInput("");
    setShowUrlInput(false);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "URL processing failed");
      }

      const data = await response.json();

      setUploads((prev) =>
        prev.map((u) =>
          u.id === uploadId
            ? {
                ...u,
                status: "processing",
                progress: 50,
                materialId: data.materialId,
              }
            : u
        )
      );

      await pollProcessingStatus(uploadId, data.materialId);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "URL processing failed";
      setUploads((prev) =>
        prev.map((u) =>
          u.id === uploadId ? { ...u, status: "error", error: errorMessage } : u
        )
      );
      onError?.(errorMessage);
    }
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const getTypeIcon = (type: UploadStatus["type"]) => {
    switch (type) {
      case "youtube":
        return <Video className="w-4 h-4" />;
      case "url":
        return <Globe className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
          transition-all duration-200
          ${
            isDragging
              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
              : "border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          aria-label="Upload files (PDF, DOCX, TXT, or Markdown)"
        />

        <div className="flex flex-col items-center gap-3">
          <div
            className={`
            p-3 rounded-full transition-colors
            ${isDragging ? "bg-blue-100 dark:bg-blue-900" : "bg-gray-100 dark:bg-gray-800"}
          `}
          >
            <Upload
              className={`w-6 h-6 ${isDragging ? "text-blue-500" : "text-gray-500"}`}
            />
          </div>

          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              Drop files here or click to upload
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              PDF, DOCX, TXT, or Markdown files (max 10MB)
            </p>
          </div>

          <div className="flex gap-2 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <File className="w-3 h-3" /> PDF
            </span>
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" /> DOCX
            </span>
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" /> TXT/MD
            </span>
          </div>
        </div>
      </div>

      {/* URL Input */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowUrlInput(!showUrlInput)}
          aria-expanded={showUrlInput}
          aria-controls="url-input-form"
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
            transition-colors
            ${
              showUrlInput
                ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            }
          `}
        >
          <Link className="w-4 h-4" aria-hidden="true" />
          Add URL
        </button>
      </div>

      <AnimatePresence>
        {showUrlInput && (
          <motion.form
            id="url-input-form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleUrlSubmit}
            className="flex gap-2"
          >
            <label htmlFor="url-input" className="sr-only">
              Enter URL to process
            </label>
            <input
              id="url-input"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://... or YouTube URL"
              className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              type="submit"
              disabled={!urlInput.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Process
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Upload List */}
      <AnimatePresence>
        {uploads.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-2"
          >
            {uploads.map((upload) => (
              <motion.div
                key={upload.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <div className="text-gray-500 dark:text-gray-400">
                  {getTypeIcon(upload.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {upload.name}
                  </p>

                  {upload.status === "error" ? (
                    <p className="text-xs text-red-500">{upload.error}</p>
                  ) : (
                    <div className="mt-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${upload.progress}%` }}
                        className={`h-full rounded-full ${
                          upload.status === "completed"
                            ? "bg-green-500"
                            : "bg-blue-500"
                        }`}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {upload.status === "uploading" && (
                    <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                  )}
                  {upload.status === "processing" && (
                    <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                  )}
                  {upload.status === "completed" && (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  )}
                  {upload.status === "error" && (
                    <AlertCircle className="w-4 h-4 text-red-500" />
                  )}

                  <button
                    onClick={() => removeUpload(upload.id)}
                    aria-label={`Remove ${upload.name}`}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <X className="w-4 h-4 text-gray-400" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
