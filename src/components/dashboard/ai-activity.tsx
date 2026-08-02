"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Bot,
  CheckCircle,
  Loader2,
  AlertCircle,
  Brain,
  FileQuestion,
  MessageSquare,
  ClipboardCheck
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeTime } from "@/lib/utils";
import type { AgentRun } from "@/types/database";

interface AIActivityProps {
  agentRuns: AgentRun[];
}

const agentIcons: Record<string, React.ElementType> = {
  content_analyzer: Brain,
  quiz_generator: FileQuestion,
  tutor: MessageSquare,
  evaluator: ClipboardCheck,
};

const agentLabels: Record<string, string> = {
  content_analyzer: "Content Analyzer",
  quiz_generator: "Quiz Generator",
  tutor: "AI Tutor",
  evaluator: "Evaluator",
};

const statusConfig: Record<string, {
  icon: React.ElementType;
  color: string;
  bgColor: string;
  label: string;
  animate?: boolean;
}> = {
  pending: {
    icon: Loader2,
    color: "text-muted-foreground",
    bgColor: "bg-muted",
    label: "Pending",
  },
  running: {
    icon: Loader2,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    label: "Running",
    animate: true,
  },
  completed: {
    icon: CheckCircle,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    label: "Completed",
  },
  failed: {
    icon: AlertCircle,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    label: "Failed",
  },
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, x: 20 },
  show: { opacity: 1, x: 0 },
};

export function AIActivity({ agentRuns }: AIActivityProps) {
  if (agentRuns.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            AI Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Bot}
            title="No AI activity yet"
            description="Generate a quiz to see AI agents in action!"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            AI Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {agentRuns.map((run) => {
              const AgentIcon = agentIcons[run.agent_type] || Bot;
              const status = statusConfig[run.status];
              const StatusIcon = status.icon;

              return (
                <motion.div
                  key={run.id}
                  variants={item}
                  className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                >
                  <div className={`h-10 w-10 rounded-lg ${status.bgColor} flex items-center justify-center`}>
                    <AgentIcon className={`h-5 w-5 ${status.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {agentLabels[run.agent_type]}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StatusIcon
                        className={`h-3 w-3 ${status.color} ${status.animate ? "animate-spin" : ""}`}
                      />
                      <span className={`text-xs ${status.color}`}>
                        {status.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        • {formatRelativeTime(new Date(run.created_at))}
                      </span>
                    </div>
                  </div>
                  {run.execution_time_ms && run.status === "completed" && (
                    <span className="text-xs text-muted-foreground">
                      {(run.execution_time_ms / 1000).toFixed(1)}s
                    </span>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
