"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Upload,
  FileText,
  Link as LinkIcon,
  Sparkles,
  Settings2,
  Play,
  Loader2,
} from "lucide-react";

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";

export default function WorkspacePage() {
  const [content, setContent] = React.useState("");
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [settings, setSettings] = React.useState({
    questionCount: 10,
    difficulty: "medium",
    questionTypes: ["mcq", "short", "boolean"],
    useWikipedia: false,
  });

  const handleGenerate = () => {
    setIsGenerating(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsGenerating(false);
          return 100;
        }
        return prev + 10;
      });
    }, 500);
  };

  return (
    <DashboardShell title="AI Workspace" subtitle="Create quizzes from your content">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Content Input
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="text" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="text">
                    <FileText className="h-4 w-4 mr-2" />
                    Text
                  </TabsTrigger>
                  <TabsTrigger value="upload">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </TabsTrigger>
                  <TabsTrigger value="url">
                    <LinkIcon className="h-4 w-4 mr-2" />
                    URL
                  </TabsTrigger>
                  <TabsTrigger value="youtube">
                    <YoutubeIcon className="h-4 w-4 mr-2" />
                    YouTube
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="text" className="mt-4">
                  <textarea
                    className="w-full h-64 p-4 rounded-xl bg-muted/50 border border-border resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Paste your study content here... The AI will analyze it and generate relevant questions."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </TabsContent>

                <TabsContent value="upload" className="mt-4">
                  <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-primary/50 transition-colors cursor-pointer">
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">Drop your files here</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Supports PDF, DOCX, TXT files up to 10MB
                    </p>
                    <Button variant="outline">Browse Files</Button>
                  </div>
                </TabsContent>

                <TabsContent value="url" className="mt-4">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Google Docs URL
                      </label>
                      <Input
                        type="url"
                        placeholder="https://docs.google.com/document/d/..."
                        className="bg-muted/50"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Web Page URL
                      </label>
                      <Input
                        type="url"
                        placeholder="https://example.com/article"
                        className="bg-muted/50"
                      />
                    </div>
                    <Button variant="outline" className="w-full">
                      <LinkIcon className="h-4 w-4 mr-2" />
                      Fetch Content
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="youtube" className="mt-4">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        YouTube Video URL
                      </label>
                      <Input
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="bg-muted/50"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      We&apos;ll extract the transcript and generate questions from the video content.
                    </p>
                    <Button variant="outline" className="w-full">
                      <YoutubeIcon className="h-4 w-4 mr-2" />
                      Extract Transcript
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Generate Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Button
              variant="gradient"
              size="xl"
              className="w-full"
              onClick={handleGenerate}
              disabled={isGenerating || !content}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Generating Quiz...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5 mr-2" />
                  Generate Quiz
                </>
              )}
            </Button>

            {isGenerating && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Processing content...</span>
                  <span className="font-medium">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </motion.div>
        </div>

        {/* Settings Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="h-5 w-5 text-primary" />
                Quiz Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Question Count */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Number of Questions</label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        questionCount: Math.max(1, s.questionCount - 1),
                      }))
                    }
                  >
                    -
                  </Button>
                  <span className="text-2xl font-bold w-12 text-center">
                    {settings.questionCount}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        questionCount: Math.min(50, s.questionCount + 1),
                      }))
                    }
                  >
                    +
                  </Button>
                </div>
              </div>

              {/* Difficulty */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Difficulty Level</label>
                <div className="flex gap-2">
                  {["easy", "medium", "hard"].map((level) => (
                    <Button
                      key={level}
                      variant={settings.difficulty === level ? "default" : "outline"}
                      size="sm"
                      className="flex-1 capitalize"
                      onClick={() => setSettings((s) => ({ ...s, difficulty: level }))}
                    >
                      {level}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Question Types */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Question Types</label>
                <div className="space-y-2">
                  {[
                    { id: "mcq", label: "Multiple Choice" },
                    { id: "short", label: "Short Answer" },
                    { id: "boolean", label: "True/False" },
                  ].map((type) => (
                    <label
                      key={type.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                    >
                      <span className="text-sm">{type.label}</span>
                      <Switch
                        checked={settings.questionTypes.includes(type.id)}
                        onCheckedChange={(checked) =>
                          setSettings((s) => ({
                            ...s,
                            questionTypes: checked
                              ? [...s.questionTypes, type.id]
                              : s.questionTypes.filter((t) => t !== type.id),
                          }))
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Wikipedia Enhancement */}
              <div className="space-y-2">
                <label className="flex items-center justify-between p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors">
                  <div>
                    <span className="text-sm font-medium block">Wikipedia Enhancement</span>
                    <span className="text-xs text-muted-foreground">
                      Enrich content with Wikipedia data
                    </span>
                  </div>
                  <Switch
                    checked={settings.useWikipedia}
                    onCheckedChange={(checked) =>
                      setSettings((s) => ({ ...s, useWikipedia: checked }))
                    }
                  />
                </label>
              </div>
            </CardContent>
          </Card>

          {/* AI Status */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-card" />
                </div>
                <div>
                  <p className="font-medium">AI Ready</p>
                  <p className="text-xs text-muted-foreground">All agents operational</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
