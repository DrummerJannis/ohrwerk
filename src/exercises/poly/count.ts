import { chordMusical, sequenceMusical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { REGISTER_RANGES, joinMusical, pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { retry } from './shared';

export const COUNTS = [2, 3, 4, 5, 6] as const;
export type ToneCount = (typeof COUNTS)[number];

/** Karte „Wie viele Töne?“, z. B. `count:4`. */
export function countItem(count: ToneCount): ItemKey {
  return `count:${String(count)}`;
}

export function parseCountItem(item: ItemKey): ToneCount | null {
  const [kind, raw, rest] = item.split(':');
  if (kind !== 'count' || rest !== undefined) return null;
  const count = Number(raw);
  return (COUNTS as readonly number[]).includes(count) ? (count as ToneCount) : null;
}

export interface CountQuestion extends BaseQuestion {
  count: ToneCount;
  /** Klingende Töne von unten nach oben. */
  pitches: number[];
}

/** Abstände zwischen Nachbartönen in Halbtönen: nie enger als eine kleine Terz. */
const MIN_GAP = 3;
const MAX_GAP = 9;

/** Feste, gut durchhörbare Klänge (lauter verschiedene Tonklassen) fürs Lernheft. */
const EXAMPLES: Record<ToneCount, number[]> = {
  2: [60, 67],
  3: [60, 64, 67],
  4: [48, 55, 64, 71],
  5: [48, 55, 62, 69, 76],
  6: [48, 55, 64, 71, 74, 78],
};

/**
 * `count` Töne mit lauter verschiedenen Tonklassen (keine Oktavverdopplung, die mit dem
 * Grundton verschmelzen würde) und Abständen von einer kleinen Terz bis zu einer großen Sexte.
 */
export function countPitches(rng: Rng, count: number, low: number, high: number): number[] {
  return retry(
    200,
    () => {
      const gaps = Array.from({ length: count - 1 }, () => rng.int(MIN_GAP, MAX_GAP));
      const span = gaps.reduce((a, b) => a + b, 0);
      if (span > high - low) return null;
      let pitch = rng.int(low, high - span);
      const pitches = [pitch];
      for (const gap of gaps) {
        pitch += gap;
        pitches.push(pitch);
      }
      const classes = new Set(pitches.map((p) => p % 12));
      return classes.size === pitches.length ? pitches : null;
    },
    () => {
      const shape = EXAMPLES[count as ToneCount];
      const shift = Math.max(low - (shape[0] ?? low), Math.min(0, high - (shape.at(-1) ?? high)));
      return shape.map((p) => p + shift);
    },
  );
}

function requireItem(item: ItemKey): ToneCount {
  const count = parseCountItem(item);
  if (count === null) throw new Error(`Keine Zähl-Karte: ${item}`);
  return count;
}

/** Wie viele Töne klingen gleichzeitig (2–6)? */
export const polyCount: ExerciseLogic<CountQuestion, ItemKey> = {
  id: 'poly.count',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => COUNTS.map(countItem),
  isItem: (item) => parseCountItem(item) !== null,

  generate(config: ExerciseConfig, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const count = requireItem(item);
    const voice = pickVoice(config, rng);
    // Lage ohne Rücksicht auf die Klangfarbe: Bis zu sechs Töne brauchen gut zwei Oktaven.
    const range = REGISTER_RANGES[config.register];
    return { item, voice, count, pitches: countPitches(rng, count, range.low, range.high) };
  },

  example(item) {
    const count = requireItem(item);
    return { item, voice: 'piano', count, pitches: [...EXAMPLES[count]] };
  },

  choices(config) {
    return [...(config.answerItems ?? config.items)]
      .filter((item) => parseCountItem(item) !== null)
      .sort((a, b) => (parseCountItem(a) ?? 0) - (parseCountItem(b) ?? 0));
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseCountItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    const chord = chordMusical(q.pitches, 3);
    return {
      main: chord,
      // Arpeggiert wäre die Antwort einfach abzählbar.
      canArpeggiate: false,
      tempo: 90,
      // Nach der Antwort: Ton für Ton von unten nach oben, dann noch einmal zusammen.
      solution: joinMusical([sequenceMusical(q.pitches, 0.75), chord], 0.5),
    };
  },

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseCountItem(a);
    const y = parseCountItem(b);
    if (x === null || y === null) return 0;
    return Math.max(0, 1 - Math.abs(x - y) / 4);
  },

  rtThresholdMs: (q) => 2000 + 400 * q.count,
};
