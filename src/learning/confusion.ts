import type { ExerciseId, ItemKey } from '@/exercises/types';
import { WAVER_WEIGHT } from './certainty';

/** Halbwertszeit der Verwechslungen (PLAN.md, Abschnitt 7.4). */
export const CONFUSION_HALF_LIFE_DAYS = 14;
/** Ab diesem Wert (beide Richtungen addiert) gibt es einen Kontrast-Drill. */
export const CONTRAST_THRESHOLD = 1.5;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ConfusionEvent {
  at: number;
  exercise: ExerciseId;
  expected: ItemKey;
  given: ItemKey;
  /** Nur geschwankt, am Ende aber anders geantwortet (D-137): zählt halb. */
  light?: boolean;
}

export interface ConfusionPair {
  exercise: ExerciseId;
  /** Die beiden Karten, alphabetisch sortiert. */
  a: ItemKey;
  b: ItemKey;
  /** Abklingende Summe beider Richtungen. */
  score: number;
  /** Wie oft a als b und b als a gegeben wurde (ohne Abklingen). */
  count: number;
  /** Wie oft man zwischen beiden geschwankt hat, ohne sich am Ende zu irren (D-137). */
  wavers: number;
}

/** Gewicht einer Verwechslung nach ihrem Alter. */
export function decayWeight(ageMs: number): number {
  return 0.5 ** (Math.max(0, ageMs) / (CONFUSION_HALF_LIFE_DAYS * DAY_MS));
}

/** Matrix „richtig → gegeben“ pro Übung mit Abklingen. */
export function confusionMatrix(
  events: readonly ConfusionEvent[],
  now: number,
): Map<ExerciseId, Map<ItemKey, Map<ItemKey, number>>> {
  const matrix = new Map<ExerciseId, Map<ItemKey, Map<ItemKey, number>>>();
  for (const e of events) {
    if (e.expected === e.given || e.light) continue;
    let rows = matrix.get(e.exercise);
    if (!rows) matrix.set(e.exercise, (rows = new Map<ItemKey, Map<ItemKey, number>>()));
    let row = rows.get(e.expected);
    if (!row) rows.set(e.expected, (row = new Map<ItemKey, number>()));
    row.set(e.given, (row.get(e.given) ?? 0) + decayWeight(now - e.at));
  }
  return matrix;
}

/** Paare nach Stärke, stärkstes zuerst. Schwanken zählt halb so viel wie Verwechseln. */
export function confusionPairs(events: readonly ConfusionEvent[], now: number): ConfusionPair[] {
  const pairs = new Map<string, ConfusionPair>();
  for (const e of events) {
    if (e.expected === e.given) continue;
    const [a, b] = [e.expected, e.given].sort() as [ItemKey, ItemKey];
    const key = `${e.exercise}|${a}|${b}`;
    const pair = pairs.get(key) ?? { exercise: e.exercise, a, b, score: 0, count: 0, wavers: 0 };
    pair.score += (e.light ? WAVER_WEIGHT : 1) * decayWeight(now - e.at);
    if (e.light) pair.wavers += 1;
    else pair.count += 1;
    pairs.set(key, pair);
  }
  return [...pairs.values()].sort((x, y) => y.score - x.score || x.a.localeCompare(y.a));
}

/** Paare, die einen Kontrast-Drill bekommen. */
export function contrastPairs(
  events: readonly ConfusionEvent[],
  now: number,
  limit = 5,
): ConfusionPair[] {
  return confusionPairs(events, now)
    .filter((p) => p.score >= CONTRAST_THRESHOLD)
    .slice(0, limit);
}
