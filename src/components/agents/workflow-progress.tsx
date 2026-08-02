"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Loader2,
  AlertCircle,
  FileText,
  BookOpen,
  Brain,
  HelpCircle,
  Layers,
  GraduationCap,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgentType, AgentStatus, WorkflowProgress } from "@/agents/shared/types";

interface WorkflowProgressProps {
  progress: WorkflowProgress;
  className?: string;
}

interface AgentStep {
  type: AgentType;
  label: string;
  description: string;
  icon: React.ElementType;
}

const AGENT_STEPS: AgentStep[] = [
  {
    type: "content_analyzer",
    label: "Content Analyzer",
    description: "Parsing and cleaning content",
    icon: FileText,
  },
  {
    type: "summarizer",
    label: "Summarizer",
    description: "Creating structured summary",
    icon: BookOpen,
  },
  {
    type: "knowledge_extractor",
    label: "Knowledge Extractor",
    description: "Extracting concepts and definitions",
    icon: Brain,
  },
  {
    type: "quiz_generator",
    label: "Quiz Generator",
    description: "Generating quiz questions",
    icon: HelpCircle,
  },
  {
    type: "flashcard_generator",
    label: "Flashcard Generator",
    description: "Creating flashcards",
    icon: Layers,
  },
  {
    type: "tutor",
    label: "Tutor Preparation",
    description: "Preparing study context",
    icon: GraduationCap,
  },
  {
    type: "planner",
    label: "Study Planner",
    description: "Creating study plan",
    icon: Calendar,
  },
];

function getStepStatus(
  step: AgentStep,
  progress: WorkflowProgress
): AgentStatus {
  if (progress.completedSteps.includes(step.type)) {
    return "completed";
  }
  if (progress.currentAgent === step.type) {
    return "running";
  }
  if (progress.pendingSteps.includes(step.type)) {
    return "pending";
  }
  return "idle";
}

function StepIcon({
  status,
  icon: Icon,
}: {
  status: AgentStatus;
  icon: React.ElementType;
}) {
  switch (status) {
    case "completed":
      return (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white"
        >
          <CheckCircle2 className="h-5 w-5" />
        </motion.div>
      );
    case "running":
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      );
    case "failed":
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-white">
          <AlertCircle className="h-5 w-5" />
        </div>
      );
    default:
      return (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="h-5 w-5" />
        </div>
      );
  }
}

export function WorkflowProgressDisplay({
  progress,
  className,
}: WorkflowProgressProps) {
  // Filter to only show steps that are part of the workflow
  const relevantSteps = AGENT_STEPS.filter(
    (step) =>
      progress.completedSteps.includes(step.type) ||
      progress.currentAgent === step.type ||
      progress.pendingSteps.includes(step.type)
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Processing content...</span>
          <span className="font-medium">{progress.progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-accent"
            initial={{ width: 0 }}
            animate={{ width: `${progress.progress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Steps list */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {relevantSteps.map((step, index) => {
            const status = getStepStatus(step, progress);
            const isLast = index === relevantSteps.length - 1;

            return (
              <motion.div
                key={step.type}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="relative"
              >
                {/* Connector line */}
                {!isLast && (
                  <div
                    className={cn(
                      "absolute left-4 top-10 h-full w-0.5 -translate-x-1/2",
                      status === "completed" ? "bg-emerald-500" : "bg-muted"
                    )}
                  />
                )}

                <div className="flex items-start gap-4">
                  <StepIcon status={status} icon={step.icon} />

                  <div className="flex-1 pb-6">
                    <div className="flex items-center gap-2">
                      <h4
                        className={cn(
                          "font-medium",
                          status === "completed" && "text-emerald-600 dark:text-emerald-400",
                          status === "running" && "text-primary",
                          status === "pending" && "text-muted-foreground"
                        )}
                      >
                        {step.label}
                      </h4>
                      {status === "running" && (
                        <span className="text-xs text-primary animate-pulse">
                          Running...
                        </span>
                      )}
                      {status === "completed" && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Status message */}
      {progress.status === "completed" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Processing complete! Your study materials are ready.
          </span>
        </motion.div>
      )}

      {progress.status === "failed" && progress.error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 border border-destructive/20"
        >
          <AlertCircle className="h-5 w-5 text-destructive" />
          <span className="text-sm font-medium text-destructive">
            {progress.error.message}
          </span>
        </motion.div>
      )}
    </div>
  );
}

/**
 * Compact version for displaying in cards
 */
export function WorkflowProgressCompact({
  progress,
  className,
}: WorkflowProgressProps) {
  const completedCount = progress.completedSteps.length;
  const totalCount =
    progress.completedSteps.length + progress.pendingSteps.length + (progress.currentAgent ? 1 : 0);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {progress.currentAgent
            ? AGENT_STEPS.find((s) => s.type === progress.currentAgent)?.label || "Processing"
            : progress.status === "completed"
            ? "Complete"
            : "Waiting"}
        </span>
        <span className="font-medium">
          {completedCount}/{totalCount}
        </span>
      </div>
      <div className="h-1 rounded-full bg-muted overflow-hidden">
        <motion.div
          className={cn(
            "h-full",
            progress.status === "completed"
              ? "bg-emerald-500"
              : progress.status === "failed"
              ? "bg-destructive"
              : "bg-primary"
          )}
          initial={{ width: 0 }}
          animate={{ width: `${progress.progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
    </div>
  );
}

/**
 * Hook for streaming workflow progress
 */
export function useWorkflowProgress(materialId: string, content: string) {
  const [progress, setProgress] = React.useState<WorkflowProgress | null>(null);
  const [result, setResult] = React.useState<unknown>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const startProcessing = React.useCallback(async () => {
    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const eventSource = new EventSource(
        `/api/process?materialId=${encodeURIComponent(materialId)}&content=${encodeURIComponent(content)}`
      );

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "complete") {
          setResult(data.result);
          setIsProcessing(false);
          eventSource.close();
        } else if (data.type === "error") {
          setError(data.error);
          setIsProcessing(false);
          eventSource.close();
        } else {
          setProgress(data);
        }
      };

      eventSource.onerror = () => {
        setError("Connection lost. Please try again.");
        setIsProcessing(false);
        eventSource.close();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed");
      setIsProcessing(false);
    }
  }, [materialId, content]);

  return {
    progress,
    result,
    error,
    isProcessing,
    startProcessing,
  };
}
