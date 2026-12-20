import { toneMusical } from '@/audio/plan';
import { pickItem, pickVoice, rangeFor } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { pickLow, twoTones } from './shared';

/**
 * Höher, tiefer oder gleich? Zwei Töne nacheinander.
 * - `pitch:hl:<stufe>`: höher oder tiefer mit Abständen in Halbtönen.
 * - `pitch:same:<cent>`: höher, tiefer oder gleich mit Abständen in Cent (D-019).
 */
export type HlLevel = 'wide' | 'third' | 'step';
export type SameLevel = 100 | 50 | 30 | 20 | 10 | 5;
export type Relation = 'lower' | 'same' | 'higher';

/** Halbtonabstände der Stufen. */
export const HL_LEVELS: Record<HlLevel, { min: number; max: number }> = {
  wide: { min: 7, max: 12 },
  third: { min: 3, max: 5 },
  step: { min: 1, max: 2 },
};
const HL_ORDER: readonly HlLevel[] = ['wide', 'third', 'step'];
export const SAME_LEVELS: readonly SameLevel[] = [100, 50, 30, 20, 10, 5];

export type CompareKey = { family: 'hl'; level: HlLevel } | { family: 'same'; cents: SameLevel };

export function hlItem(level: HlLevel): ItemKey {
  return `pitch:hl:${level}`;
}

export function sameItem(cents: SameLevel): ItemKey {
  return `pitch:same:${String(cents)}`;
}

export function parsePitchCompareItem(item: ItemKey): CompareKey | null {
  const [kind, family, value] = item.split(':');
  if (kind !== 'pitch' || value === undefined) return null;
  if (family === 'hl' && (HL_ORDER as readonly string[]).includes(value)) {
    return { family, level: value as HlLevel };
  }
  if (family === 'same') {
    const cents = Number(value);
    if ((SAME_LEVELS as readonly number[]).includes(cents))
      return { family, cents: cents as SameLevel };
  }
  return null;
}

export interface PitchCompareQuestion extends BaseQuestion {
  first: number;
  /** Zweiter Ton, bei Cent-Stufen mit Nachkommastellen. */
  second: number;
  relation: Relation;
}

function requireKey(item: ItemKey): CompareKey {
  const key = parsePitchCompareItem(item);
  if (!key) throw new Error(`Keine Tonhöhen-Karte: ${item}`);
  return key;
}

/** Rang einer Karte von leicht (0) nach schwer. */
function difficulty(key: CompareKey): number {
  return key.family === 'hl'
    ? HL_ORDER.indexOf(key.level)
    : HL_ORDER.length + SAME_LEVELS.indexOf(key.cents);
}

export const pitchCompare: ExerciseLogic<PitchCompareQuestion, Relation> = {
  id: 'pitch.compare',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...HL_ORDER.map(hlItem), ...SAME_LEVELS.map(sameItem)],
  isItem: (item) => parsePitchCompareItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const key = requireKey(item);
    const voice = pickVoice(config, rng);
    const range = rangeFor(config.register, voice);
    if (key.family === 'hl') {
      const { min, max } = HL_LEVELS[key.level];
      const diff = rng.int(min, max);
      const relation: Relation = rng.chance(0.5) ? 'higher' : 'lower';
      const low = pickLow(rng, range, diff);
      const [first, second] = relation === 'higher' ? [low, low + diff] : [low + diff, low];
      return { item, voice, first, second, relation };
    }
    const relation = rng.pick(['lower', 'same', 'higher'] as const);
    const first = pickLow(rng, { low: range.low + 1, high: range.high - 1 }, 0);
    const offset = relation === 'same' ? 0 : (relation === 'higher' ? 1 : -1) * (key.cents / 100);
    return { item, voice, first, second: first + offset, relation };
  },

  example(item) {
    const key = requireKey(item);
    const offset = key.family === 'hl' ? HL_LEVELS[key.level].min : key.cents / 100;
    return { item, voice: 'piano', first: 60, second: 60 + offset, relation: 'higher' };
  },

  choices: (_config, q) =>
    requireKey(q.item).family === 'hl' ? ['lower', 'higher'] : ['lower', 'same', 'higher'],

  solution: (q) => q.relation,

  evaluate(q, answer) {
    const correct = answer === q.relation;
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: twoTones(q.first, q.second),
    reference: toneMusical(q.first, 1.5),
    canArpeggiate: false,
    tempo: 80,
  }),

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parsePitchCompareItem(a);
    const y = parsePitchCompareItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    const total = HL_ORDER.length + SAME_LEVELS.length;
    return Math.max(0, 1 - Math.abs(difficulty(x) - difficulty(y)) / total);
  },

  rtThresholdMs: () => 2500,
};
