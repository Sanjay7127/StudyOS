/**
 * SM-2 Spaced Repetition Algorithm
 * Implementation of the SuperMemo 2 algorithm for optimal flashcard scheduling
 */

import type { SM2Quality, SM2Result } from "../types";

/**
 * Default ease factor for new cards
 */
export const DEFAULT_EASE_FACTOR = 2.5;

/**
 * Minimum ease factor (prevents cards from becoming too difficult)
 */
export const MIN_EASE_FACTOR = 1.3;

/**
 * Quality ratings explained:
 * 0 - Complete blackout, no recall
 * 1 - Incorrect response, but upon seeing correct answer, remembered
 * 2 - Incorrect response, but correct answer seemed easy to recall
 * 3 - Correct response with serious difficulty
 * 4 - Correct response after hesitation
 * 5 - Perfect response with no hesitation
 */

/**
 * Calculate the next review parameters using SM-2 algorithm
 *
 * @param quality - User's rating (0-5)
 * @param easeFactor - Current ease factor (default 2.5)
 * @param interval - Current interval in days (0 for new cards)
 * @param repetitions - Number of successful repetitions
 * @returns New SM-2 parameters
 */
export function calculateSM2(
  quality: SM2Quality,
  easeFactor: number = DEFAULT_EASE_FACTOR,
  interval: number = 0,
  repetitions: number = 0
): SM2Result {
  // If quality < 3, the response was incorrect - reset the card
  if (quality < 3) {
    return {
      easeFactor,
      interval: 1, // Review tomorrow
      repetitions: 0, // Reset repetitions
      nextReviewAt: getNextReviewDate(1),
    };
  }

  // Calculate new ease factor
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const newEaseFactor = Math.max(
    MIN_EASE_FACTOR,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  // Calculate new interval
  let newInterval: number;
  const newRepetitions = repetitions + 1;

  if (repetitions === 0) {
    // First successful review
    newInterval = 1;
  } else if (repetitions === 1) {
    // Second successful review
    newInterval = 6;
  } else {
    // Subsequent reviews: multiply previous interval by ease factor
    newInterval = Math.round(interval * newEaseFactor);
  }

  // Cap maximum interval at 365 days
  newInterval = Math.min(newInterval, 365);

  return {
    easeFactor: Math.round(newEaseFactor * 100) / 100, // Round to 2 decimals
    interval: newInterval,
    repetitions: newRepetitions,
    nextReviewAt: getNextReviewDate(newInterval),
  };
}

/**
 * Calculate the next review date
 */
function getNextReviewDate(intervalDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + intervalDays);
  date.setHours(0, 0, 0, 0); // Set to start of day
  return date.toISOString();
}

/**
 * Calculate retention score based on review history
 *
 * @param totalReviews - Total number of reviews
 * @param correctReviews - Number of correct reviews (quality >= 3)
 * @returns Retention score (0-1)
 */
export function calculateRetention(
  totalReviews: number,
  correctReviews: number
): number {
  if (totalReviews === 0) return 0;
  return Math.round((correctReviews / totalReviews) * 100) / 100;
}

/**
 * Get quality level description
 */
export function getQualityDescription(quality: SM2Quality): string {
  const descriptions: Record<SM2Quality, string> = {
    0: "Complete blackout",
    1: "Wrong, but remembered after seeing answer",
    2: "Wrong, but answer seemed familiar",
    3: "Correct, but with difficulty",
    4: "Correct, after some thought",
    5: "Perfect recall",
  };
  return descriptions[quality];
}

/**
 * Get suggested quality based on response time and correctness
 *
 * @param correct - Whether the answer was correct
 * @param responseTimeMs - Time taken to respond in milliseconds
 * @param showedHint - Whether user needed a hint
 * @returns Suggested quality rating
 */
export function suggestQuality(
  correct: boolean,
  responseTimeMs: number,
  showedHint: boolean = false
): SM2Quality {
  if (!correct) {
    // Incorrect responses
    if (responseTimeMs < 5000) return 2; // Quick but wrong
    return 1; // Slow and wrong
  }

  // Correct responses
  if (showedHint) return 3; // Needed help

  // Time-based quality for correct responses
  if (responseTimeMs < 3000) return 5; // Very fast = perfect
  if (responseTimeMs < 6000) return 4; // Fast = good
  if (responseTimeMs < 10000) return 3; // Moderate = ok
  return 3; // Slow but correct
}

/**
 * Estimate review workload for upcoming days
 *
 * @param cards - Array of cards with next_review_at dates
 * @param daysAhead - Number of days to forecast
 * @returns Array of {date, count} for each day
 */
export function forecastReviews(
  cards: Array<{ nextReviewAt: string | null }>,
  daysAhead: number = 7
): Array<{ date: string; count: number }> {
  const forecast: Record<string, number> = {};

  // Initialize days
  for (let i = 0; i < daysAhead; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];
    forecast[dateStr] = 0;
  }

  // Count cards due each day
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const card of cards) {
    if (!card.nextReviewAt) {
      // New cards count as due today
      const todayStr = today.toISOString().split("T")[0];
      if (forecast[todayStr] !== undefined) {
        forecast[todayStr]++;
      }
      continue;
    }

    const reviewDate = new Date(card.nextReviewAt);
    reviewDate.setHours(0, 0, 0, 0);

    // If due in the past, count as today
    if (reviewDate <= today) {
      const todayStr = today.toISOString().split("T")[0];
      if (forecast[todayStr] !== undefined) {
        forecast[todayStr]++;
      }
      continue;
    }

    const dateStr = reviewDate.toISOString().split("T")[0];
    if (forecast[dateStr] !== undefined) {
      forecast[dateStr]++;
    }
  }

  return Object.entries(forecast).map(([date, count]) => ({ date, count }));
}

/**
 * Calculate optimal daily review limit based on time available
 *
 * @param availableMinutes - Minutes available for flashcard review
 * @param avgSecondsPerCard - Average seconds per card (default 20)
 * @returns Recommended number of cards
 */
export function calculateDailyLimit(
  availableMinutes: number,
  avgSecondsPerCard: number = 20
): number {
  const totalSeconds = availableMinutes * 60;
  return Math.floor(totalSeconds / avgSecondsPerCard);
}
