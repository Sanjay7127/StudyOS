"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Upload, Sparkles, FileText, BookOpen, Mic, Link } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const actions = [
  {
    name: "Upload Material",
    description: "PDF, DOCX, TXT",
    icon: Upload,
    color: "from-violet-500 to-purple-600",
    href: "/workspace",
  },
  {
    name: "Generate Quiz",
    description: "AI-powered questions",
    icon: Sparkles,
    color: "from-pink-500 to-rose-600",
    href: "/workspace",
  },
  {
    name: "Paste Text",
    description: "Direct text input",
    icon: FileText,
    color: "from-blue-500 to-cyan-600",
    href: "/workspace",
  },
  {
    name: "Study Session",
    description: "Interactive learning",
    icon: BookOpen,
    color: "from-emerald-500 to-teal-600",
    href: "/workspace",
  },
  {
    name: "Voice Input",
    description: "Speak your content",
    icon: Mic,
    color: "from-amber-500 to-orange-600",
    href: "/workspace",
  },
  {
    name: "Import URL",
    description: "YouTube, Docs, Web",
    icon: Link,
    color: "from-indigo-500 to-violet-600",
    href: "/workspace",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const item = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1 },
};

export function QuickActions() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6"
    >
      {actions.map((action) => (
        <motion.div key={action.name} variants={item}>
          <Card className="card-hover cursor-pointer group border-border/50 h-full">
            <CardContent className="p-4 flex flex-col items-center text-center space-y-3">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${action.color} shadow-lg group-hover:shadow-xl transition-shadow`}
              >
                <action.icon className="h-7 w-7 text-white" />
              </motion.div>
              <div>
                <h3 className="font-medium text-sm">{action.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{action.description}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
