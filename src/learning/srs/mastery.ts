import type { ItemKey } from '@/exercises/types';
import type { SrsCard } from './srs';

/** Karte gemeistert ab dieser FSRS-Stabilität (Tage). */
export const MASTERY_STABILITY_DAYS = 7;
/** So viele letzte Versuche zählen. */
export const MASTERY_WINDOW = 10;
/** Mindestens so viele Versuche, bevor eine Karte als gemeistert gilt. */
export const MASTERY_MIN_ATTEMPTS = 5;
export const MASTERY_ACCURACY = 0.9;

export interface MasteryAttempt {
  correct: boolean;
  rtMs: number | null;
  /** Schwelle der Übung für diese Frage. */
  thresholdMs: number;
}

export interface MasteryStatus {
  mastered: boolean;
  stable: boolean;
  accurate: boolean;
  fast: boolean;
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/**
 * Gemeistert (PLAN.md, Abschnitt 7.5): Stabilität ≥ 7 Tage, ≥ 90 % der letzten 10 Versuche
 * richtig und Median der Reaktionszeit (richtige Antworten, relativ zur Schwelle) darunter.
 * `recent` sind die letzten Versuche, neueste zuerst.
 */
export function masteryOf(
  card: SrsCard | undefined,
  recent: readonly MasteryAttempt[],
): MasteryStatus {
  const window = recent.slice(0, MASTERY_WINDOW);
  const stable = card !== undefined && card.stability >= MASTERY_STABILITY_DAYS;
  const correct = window.filter((a) => a.correct).length;
  const accurate =
    window.length >= MASTERY_MIN_ATTEMPTS && correct / window.length >= MASTERY_ACCURACY - 1e-9;
  const ratios = window
    .filter((a) => a.correct && a.rtMs !== null && a.thresholdMs > 0)
    .map((a) => (a.rtMs ?? 0) / a.thresholdMs);
  const ratio = median(ratios);
  const fast = ratio !== null && ratio <= 1;
  return { mastered: stable && accurate && fast, stable, accurate, fast };
}

/** Eine Einheit ist Gold, wenn alle ihre Karten gemeistert sind. */
export function unitIsGold(
  items: readonly ItemKey[],
  isMastered: (item: ItemKey) => boolean,
): boolean {
  return items.length > 0 && items.every(isMastered);
}
