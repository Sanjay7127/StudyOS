"use client";

/**
 * RAG Chat Component
 * AI tutor chat interface with source citations
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  BookOpen,
  Lightbulb,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MessageSquare,
  Sparkles,
} from "lucide-react";

interface Citation {
  chunkId: string;
  contentPreview: string;
  confidence: number;
  pageNumber?: number;
  sectionTitle?: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  confidenceScore?: number;
  explanationMode?: "standard" | "simple" | "exam_focused";
  isStreaming?: boolean;
}

interface RAGChatProps {
  materialId: string;
  materialTitle?: string;
  sessionId?: string;
  onSessionChange?: (sessionId: string) => void;
}

type ExplanationMode = "standard" | "simple" | "exam_focused";

export function RAGChat({
  materialId,
  materialTitle,
  sessionId: initialSessionId,
  onSessionChange,
}: RAGChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [explanationMode, setExplanationMode] = useState<ExplanationMode>("standard");
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const loadSession = useCallback(async (sid: string) => {
    try {
      const response = await fetch(`/api/chat?sessionId=${sid}`);
      if (response.ok) {
        const data = await response.json();
        const loadedMessages: Message[] = data.rag_chat_messages?.map(
          (m: {
            id: string;
            role: string;
            content: string;
            citations?: Citation[];
            confidence_score?: number;
            explanation_mode?: ExplanationMode;
          }) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            citations: m.citations,
            confidenceScore: m.confidence_score,
            explanationMode: m.explanation_mode,
          })
        );
        setMessages(loadedMessages || []);
      }
    } catch {
      // Session load failed - start fresh
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (initialSessionId) {
      loadSession(initialSessionId);
    }
  }, [initialSessionId, loadSession]);

  const generateFollowUps = useCallback(async (_question: string, _answer: string) => {
    // Simple client-side follow-up generation based on the answer
    const suggestions = [
      "Can you explain this in more detail?",
      "What are the key points I should remember?",
      "Can you give me an example?",
    ];
    setFollowUpQuestions(suggestions);
  }, []);

  const sendMessage = useCallback(
    async (messageText?: string) => {
      const text = messageText || input.trim();
      if (!text || isLoading) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
      };

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setInput("");
      setIsLoading(true);
      setFollowUpQuestions([]);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            materialId,
            sessionId,
            explanationMode,
            stream: true,
          }),
        });

        if (!response.ok) {
          throw new Error("Chat request failed");
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) throw new Error("No response body");

        let fullContent = "";
        let citations: Citation[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === "citations") {
                  citations = data.citations;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMessage.id ? { ...m, citations } : m
                    )
                  );
                } else if (data.type === "content") {
                  fullContent += data.content;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, content: fullContent }
                        : m
                    )
                  );
                } else if (data.type === "done") {
                  if (data.sessionId && !sessionId) {
                    setSessionId(data.sessionId);
                    onSessionChange?.(data.sessionId);
                  }
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMessage.id
                        ? {
                            ...m,
                            isStreaming: false,
                            confidenceScore: data.confidenceScore,
                          }
                        : m
                    )
                  );
                } else if (data.type === "error") {
                  throw new Error(data.error);
                }
              } catch {
                // Skip invalid JSON lines
              }
            }
          }
        }

        // Generate follow-up questions (non-blocking)
        generateFollowUps(text, fullContent);
      } catch (error) {
        console.error("Chat error:", error);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? {
                  ...m,
                  content:
                    "I'm sorry, I encountered an error. Please try again.",
                  isStreaming: false,
                }
              : m
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    [input, isLoading, materialId, sessionId, explanationMode, onSessionChange, generateFollowUps]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getModeIcon = (mode: ExplanationMode) => {
    switch (mode) {
      case "simple":
        return <Lightbulb className="w-4 h-4" />;
      case "exam_focused":
        return <GraduationCap className="w-4 h-4" />;
      default:
        return <BookOpen className="w-4 h-4" />;
    }
  };

  const getModeLabel = (mode: ExplanationMode) => {
    switch (mode) {
      case "simple":
        return "Simple";
      case "exam_focused":
        return "Exam Focus";
      default:
        return "Standard";
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-500" />
          <span className="font-medium text-gray-900 dark:text-white">
            Chat with your material
          </span>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {(["standard", "simple", "exam_focused"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setExplanationMode(mode)}
              className={`
                flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium
                transition-colors
                ${
                  explanationMode === mode
                    ? "bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }
              `}
            >
              {getModeIcon(mode)}
              <span className="hidden sm:inline">{getModeLabel(mode)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite" aria-label="Chat messages">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Sparkles className="w-12 h-12 text-blue-500 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Ask me anything about your material
            </h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              I&apos;ll answer based on your uploaded content and cite my sources.
              Try asking about concepts, definitions, or for practice questions.
            </p>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] ${
                  message.role === "user"
                    ? "bg-blue-600 text-white rounded-2xl rounded-br-md px-4 py-2"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl rounded-bl-md px-4 py-3"
                }`}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>

                {message.isStreaming && (
                  <span className="inline-block w-2 h-4 bg-current animate-pulse ml-1" />
                )}

                {/* Citations */}
                {message.citations && message.citations.length > 0 && (
                  <CitationsPanel citations={message.citations} />
                )}

                {/* Confidence Score */}
                {message.confidenceScore !== undefined && !message.isStreaming && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <div
                      className={`px-2 py-0.5 rounded-full ${
                        message.confidenceScore > 0.7
                          ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                          : message.confidenceScore > 0.4
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                            : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                      }`}
                    >
                      {Math.round(message.confidenceScore * 100)}% confidence
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Follow-up Questions */}
      <AnimatePresence>
        {followUpQuestions.length > 0 && !isLoading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 pb-2"
          >
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              Suggested follow-ups:
            </p>
            <div className="flex flex-wrap gap-2">
              {followUpQuestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your material..."
            aria-label="Chat message input"
            rows={1}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            style={{ minHeight: "44px", maxHeight: "120px" }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            aria-label={isLoading ? "Sending message" : "Send message"}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Citations Panel Component
 */
function CitationsPanel({ citations }: { citations: Citation[] }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="mt-3 border-t border-gray-200 dark:border-gray-700 pt-2">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-label={`${citations.length} source${citations.length > 1 ? "s" : ""}, click to ${isExpanded ? "collapse" : "expand"}`}
        className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
      >
        <BookOpen className="w-3 h-3" />
        {citations.length} source{citations.length > 1 ? "s" : ""}
        {isExpanded ? (
          <ChevronUp className="w-3 h-3" />
        ) : (
          <ChevronDown className="w-3 h-3" />
        )}
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 space-y-2"
          >
            {citations.map((citation, i) => (
              <div
                key={citation.chunkId}
                className="p-2 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {citation.sectionTitle || `Source ${i + 1}`}
                    {citation.pageNumber && ` (Page ${citation.pageNumber})`}
                  </span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      citation.confidence > 0.7
                        ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {Math.round(citation.confidence * 100)}%
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3">
                  {citation.contentPreview}
                </p>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
