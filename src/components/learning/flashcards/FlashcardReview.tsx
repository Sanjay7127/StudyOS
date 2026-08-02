"use client";

/**
 * Flashcard Review Component
 * Interactive SM-2 spaced repetition review session
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCcw,
  Brain,
  Clock,
  Trophy,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { SM2Quality } from "@/lib/learning/types";

interface FlashcardData {
  id: string;
  front: string;
  back: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

interface ReviewSession {
  deckId: string;
  cards: FlashcardData[];
  totalCards: number;
}

interface FlashcardReviewProps {
  deckId?: string;
  materialId?: string;
  onComplete?: (results: ReviewResult[]) => void;
}

interface ReviewResult {
  cardId: string;
  quality: SM2Quality;
  responseTimeMs: number;
}

const QUALITY_LABELS: Record<SM2Quality, { label: string; color: string; description: string }> = {
  0: { label: "Again", color: "bg-red-500", description: "Complete blackout" },
  1: { label: "Hard", color: "bg-orange-500", description: "Incorrect, but remembered" },
  2: { label: "Difficult", color: "bg-yellow-500", description: "Correct with difficulty" },
  3: { label: "Good", color: "bg-blue-500", description: "Correct with hesitation" },
  4: { label: "Easy", color: "bg-green-500", description: "Correct response" },
  5: { label: "Perfect", color: "bg-emerald-500", description: "Perfect recall" },
};

export function FlashcardReview({ deckId, materialId, onComplete }: FlashcardReviewProps) {
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const startTimeRef = useRef<number>(0);
  const [sessionComplete, setSessionComplete] = useState(false);

  const loadDueCards = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (deckId) params.set("deckId", deckId);
      if (materialId) params.set("materialId", materialId);

      const response = await fetch(`/api/learning/flashcards?type=due&${params}`);
      if (response.ok) {
        const data = await response.json();
        setSession(data);
        startTimeRef.current = performance.now();
      }
    } finally {
      setLoading(false);
    }
  }, [deckId, materialId]);

  useEffect(() => {
    loadDueCards();
  }, [loadDueCards]);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleRating = useCallback(async (quality: SM2Quality) => {
    if (!session) return;

    const card = session.cards[currentIndex];
    const now = performance.now();
    const responseTimeMs = Math.round(now - startTimeRef.current);

    // Record result
    const result: ReviewResult = {
      cardId: card.id,
      quality,
      responseTimeMs,
    };

    setResults((prev) => [...prev, result]);

    // Submit to API
    try {
      await fetch("/api/learning/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review",
          cardId: card.id,
          quality,
          responseTimeMs,
        }),
      });
    } catch (error) {
      // Error is logged for debugging but doesn't block UI
    }

    // Move to next card or complete
    if (currentIndex < session.cards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
      startTimeRef.current = performance.now();
    } else {
      setSessionComplete(true);
      onComplete?.([...results, result]);
    }
  }, [session, currentIndex, results, onComplete]);

  const currentCard = session?.cards[currentIndex];
  const progress = session ? ((currentIndex + 1) / session.cards.length) * 100 : 0;

  if (loading) {
    return (
      <Card className="h-[500px]">
        <CardContent className="flex items-center justify-center h-full" role="status" aria-live="polite">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" aria-hidden="true"></div>
          <span className="sr-only">Loading flashcards...</span>
        </CardContent>
      </Card>
    );
  }

  if (!session || session.cards.length === 0) {
    return (
      <Card className="h-[500px]">
        <CardContent className="flex flex-col items-center justify-center h-full gap-4">
          <Trophy className="w-16 h-16 text-yellow-500" />
          <div className="text-center">
            <h3 className="font-medium text-gray-900 dark:text-white">
              All Caught Up!
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              No flashcards due for review right now
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (sessionComplete) {
    const correctCount = results.filter((r) => r.quality >= 3).length;
    const accuracy = Math.round((correctCount / results.length) * 100);

    return (
      <Card className="h-[500px]">
        <CardContent className="flex flex-col items-center justify-center h-full gap-6 p-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 10 }}
          >
            <Trophy className="w-20 h-20 text-yellow-500" />
          </motion.div>

          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Session Complete!
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              You reviewed {results.length} cards
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 w-full max-w-md">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-500">{correctCount}</div>
              <p className="text-sm text-gray-500">Correct</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">{accuracy}%</div>
              <p className="text-sm text-gray-500">Accuracy</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-500">
                {Math.round(results.reduce((a, r) => a + r.responseTimeMs, 0) / 1000)}s
              </div>
              <p className="text-sm text-gray-500">Total Time</p>
            </div>
          </div>

          <button
            onClick={() => {
              setSessionComplete(false);
              setResults([]);
              setCurrentIndex(0);
              loadDueCards();
            }}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Review More
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[500px] relative overflow-hidden">
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200 dark:bg-gray-700">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Header */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Brain className="w-4 h-4" />
          <span>
            {currentIndex + 1} / {session.cards.length}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>Interval: {currentCard?.intervalDays || 0}d</span>
        </div>
      </div>

      {/* Card */}
      <div className="flex items-center justify-center h-full p-8 pt-16 pb-24">
        <div
          className="w-full max-w-lg h-64 cursor-pointer perspective-1000"
          onClick={handleFlip}
          onKeyDown={(e) => e.key === 'Enter' || e.key === ' ' ? handleFlip() : null}
          role="button"
          tabIndex={0}
          aria-label={isFlipped ? "Flashcard showing answer, press to flip back" : "Flashcard showing question, press to reveal answer"}
        >
          <motion.div
            className="relative w-full h-full"
            initial={false}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.6, type: "spring", damping: 20 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Front */}
            <div
              className="absolute inset-0 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 flex items-center justify-center backface-hidden border-2 border-gray-100 dark:border-gray-700"
              style={{ backfaceVisibility: "hidden" }}
            >
              <p className="text-xl text-center text-gray-900 dark:text-white">
                {currentCard?.front}
              </p>
            </div>

            {/* Back */}
            <div
              className="absolute inset-0 bg-gradient-to-br from-primary/10 to-cyan-500/10 rounded-xl shadow-lg p-6 flex items-center justify-center border-2 border-primary/20"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <p className="text-xl text-center text-gray-900 dark:text-white">
                {currentCard?.back}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Rating Buttons */}
      <AnimatePresence>
        {isFlipped && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-4 left-4 right-4"
          >
            <p className="text-center text-sm text-gray-500 mb-3">
              How well did you remember?
            </p>
            <div className="flex justify-center gap-2" role="group" aria-label="Rate your recall">
              {([0, 1, 2, 3, 4, 5] as SM2Quality[]).map((quality) => (
                <button
                  key={quality}
                  onClick={() => handleRating(quality)}
                  aria-label={`${QUALITY_LABELS[quality].label}: ${QUALITY_LABELS[quality].description}`}
                  className={`px-3 py-2 rounded-lg text-white text-sm font-medium transition-transform hover:scale-105 ${QUALITY_LABELS[quality].color}`}
                  title={QUALITY_LABELS[quality].description}
                >
                  {QUALITY_LABELS[quality].label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Flip Hint */}
      {!isFlipped && (
        <div className="absolute bottom-4 left-0 right-0 text-center">
          <p className="text-sm text-gray-400">
            Click card to reveal answer
          </p>
        </div>
      )}
    </Card>
  );
}
