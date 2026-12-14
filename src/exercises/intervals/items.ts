import {
  INTERVALS,
  intervalDef,
  isIntervalId,
  SIMPLE_INTERVALS,
  type IntervalDirection,
  type IntervalId,
} from '@/theory/intervals';
import type { ItemKey } from '../types';

export const DIRECTIONS: readonly IntervalDirection[] = ['up', 'down', 'harmonic'];

export function isDirection(value: string): value is IntervalDirection {
  return (DIRECTIONS as readonly string[]).includes(value);
}

/** Karte „Intervall erkennen“, z. B. `interval:k6:down`. */
export function intervalItem(id: IntervalId, direction: IntervalDirection): ItemKey {
  return `interval:${id}:${direction}`;
}

export interface IntervalItem {
  interval: IntervalId;
  direction: IntervalDirection;
}

export function parseIntervalItem(item: ItemKey): IntervalItem | null {
  const [kind, id, direction] = item.split(':');
  if (kind !== 'interval' || id === undefined || direction === undefined) return null;
  if (!isIntervalId(id) || !isDirection(direction)) return null;
  return { interval: id, direction };
}

/** Alle Karten zu Intervallen und Richtungen. */
export function intervalItems(
  ids: readonly IntervalId[],
  directions: readonly IntervalDirection[],
): ItemKey[] {
  return directions.flatMap((d) => ids.map((id) => intervalItem(id, d)));
}

export const SIMPLE_IDS: readonly IntervalId[] = SIMPLE_INTERVALS.map((i) => i.id);
export const ALL_IDS: readonly IntervalId[] = INTERVALS.map((i) => i.id);
/** Einfache Intervalle ohne Prime (Schritte in Ketten, Vergleiche). */
export const STEP_IDS: readonly IntervalId[] = SIMPLE_IDS.filter((id) => id !== 'r1');

export function semitones(id: IntervalId): number {
  return intervalDef(id).semitones;
}

export function sortBySize(ids: Iterable<IntervalId>): IntervalId[] {
  return [...new Set(ids)].sort((a, b) => semitones(a) - semitones(b));
}

/**
 * Typische Verwechslungen, die sich besonders ähnlich anhören (Ähnlichkeit 0,95).
 * Sonst gilt: je näher die Halbtonzahl, desto ähnlicher.
 */
const CURATED_PAIRS: readonly (readonly [IntervalId, IntervalId])[] = [
  ['r4', 'r5'],
  ['k3', 'g3'],
  ['k2', 'g2'],
  ['k6', 'g6'],
  ['k7', 'g7'],
  ['g6', 'k7'],
  ['tt', 'r4'],
  ['tt', 'r5'],
  ['r8', 'r5'],
  ['g7', 'r8'],
  ['r1', 'k2'],
  ['k9', 'g9'],
  ['k10', 'g10'],
  ['r11', 'r12'],
  ['k13', 'g13'],
  ['k14', 'g14'],
];

export function intervalSimilarity(a: IntervalId, b: IntervalId): number {
  if (a === b) return 1;
  if (CURATED_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return 0.95;
  const diff = Math.abs(semitones(a) - semitones(b));
  return Math.max(0, 0.9 - diff * 0.12);
}
