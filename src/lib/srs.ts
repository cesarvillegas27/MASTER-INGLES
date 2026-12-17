import type { MasteryStatus, VocabularyEntry } from '../types';

// Adaptive Spaced Repetition schedule matching user requirements:
// 1st review: same day (0), 2nd: 1 day, 3rd: 3 days, 4th: 7 days, 5th: 14 days, 6th+: 30+ days
const BASE_INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];

export type ReviewGrade = 'wrong' | 'hard' | 'correct';

export function computeNextSrsState(
  entry: Pick<
    VocabularyEntry,
    'srsIntervalDays' | 'srsEaseFactor' | 'srsRepetitions' | 'mistakeCount'
  >,
  grade: ReviewGrade
): {
  srsIntervalDays: number;
  srsEaseFactor: number;
  srsRepetitions: number;
  nextReviewAt: string;
  lastResult: 'correct' | 'hard' | 'wrong';
  mistakeCount: number;
  masteryStatus: MasteryStatus;
} {
  let reps = entry.srsRepetitions;
  let ease = entry.srsEaseFactor || 2.5;
  let intervalDays = entry.srsIntervalDays;
  let mistakeCount = entry.mistakeCount || 0;

  if (grade === 'wrong') {
    reps = 0;
    intervalDays = 0; // Same day re-review
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    mistakeCount += 1;
  } else if (grade === 'hard') {
    reps = Math.max(1, reps);
    intervalDays = reps <= 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.15));
    ease = Math.max(1.3, Number((ease - 0.08).toFixed(2)));
  } else {
    reps += 1;
    if (reps < BASE_INTERVALS_DAYS.length) {
      intervalDays = BASE_INTERVALS_DAYS[reps];
    } else {
      intervalDays = Math.min(365, Math.round(intervalDays * ease));
    }
    ease = Math.min(3.2, Number((ease + 0.08).toFixed(2)));
  }

  const nextDate = new Date();
  if (intervalDays === 0) {
    // Re-schedule 2 hours later today for active recall reinforcement
    nextDate.setHours(nextDate.getHours() + 2);
  } else {
    nextDate.setDate(nextDate.getDate() + intervalDays);
  }

  let masteryStatus: MasteryStatus = 'nuevo';
  if (reps >= 4 && grade !== 'wrong') {
    masteryStatus = 'dominado';
  } else if (reps >= 1 || grade === 'hard') {
    masteryStatus = 'en_aprendizaje';
  }

  return {
    srsIntervalDays: intervalDays,
    srsEaseFactor: ease,
    srsRepetitions: reps,
    nextReviewAt: nextDate.toISOString(),
    lastResult: grade,
    mistakeCount,
    masteryStatus,
  };
}

export function isDueForReview(entry: VocabularyEntry): boolean {
  if (!entry.nextReviewAt) return true;
  return new Date(entry.nextReviewAt).getTime() <= Date.now();
}

export function formatIntervalLabel(days: number): string {
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Mañana (1 día)';
  return `En ${days} días`;
}
