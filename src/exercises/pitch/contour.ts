import { sequenceMusical, toneMusical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { pickItem, pickVoice, rangeFor } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';

/**
 * Melodiebogen: Wie verläuft eine kurze Tonfolge?
 * `contour:short:<form>` (3 Töne) und `contour:long:<form>` (4–5 Töne).
 */
export type ContourShape = 'up' | 'down' | 'arch' | 'valley' | 'wave';
export type ContourLength = 'short' | 'long';

export const SHORT_SHAPES: readonly ContourShape[] = ['up', 'down', 'arch', 'valley'];
export const LONG_SHAPES: readonly ContourShape[] = ['up', 'down', 'arch', 'valley', 'wave'];
const SHAPES: Record<ContourLength, readonly ContourShape[]> = {
  short: SHORT_SHAPES,
  long: LONG_SHAPES,
};

export function contourItem(length: ContourLength, shape: ContourShape): ItemKey {
  return `contour:${length}:${shape}`;
}

export function parseContourItem(
  item: ItemKey,
): { length: ContourLength; shape: ContourShape } | null {
  const [kind, length, shape] = item.split(':');
  if (kind !== 'contour' || (length !== 'short' && length !== 'long') || shape === undefined) {
    return null;
  }
  return SHAPES[length].includes(shape as ContourShape)
    ? { length, shape: shape as ContourShape }
    : null;
}

export interface ContourQuestion extends BaseQuestion {
  shape: ContourShape;
  pitches: number[];
}

function requireContour(item: ItemKey) {
  const parsed = parseContourItem(item);
  if (!parsed) throw new Error(`Keine Kontur-Karte: ${item}`);
  return parsed;
}

/** Richtungen der Schritte (+1 aufwärts, −1 abwärts) für eine Form. */
export function stepSigns(shape: ContourShape, notes: number, rng: Rng | null): number[] {
  const steps = notes - 1;
  switch (shape) {
    case 'up':
      return Array.from({ length: steps }, () => 1);
    case 'down':
      return Array.from({ length: steps }, () => -1);
    case 'arch':
    case 'valley': {
      // Wendepunkt nicht am Rand: mindestens ein Schritt in jede Richtung.
      const turn = rng ? rng.int(1, steps - 1) : Math.ceil(steps / 2);
      const first = shape === 'arch' ? 1 : -1;
      return Array.from({ length: steps }, (_, i) => (i < turn ? first : -first));
    }
    case 'wave': {
      const start = rng ? (rng.chance(0.5) ? 1 : -1) : 1;
      return Array.from({ length: steps }, (_, i) => (i % 2 === 0 ? start : -start));
    }
  }
}

/** Erkennt die Form einer Tonfolge (für Tests und Antworten). */
export function shapeOf(pitches: readonly number[]): ContourShape | null {
  const signs: number[] = [];
  for (let i = 1; i < pitches.length; i++) {
    const d = (pitches[i] ?? 0) - (pitches[i - 1] ?? 0);
    if (d === 0) return null;
    signs.push(Math.sign(d));
  }
  const changes = signs.filter((s, i) => i > 0 && s !== signs[i - 1]).length;
  if (changes === 0) return signs[0] === 1 ? 'up' : 'down';
  if (changes === 1) return signs[0] === 1 ? 'arch' : 'valley';
  return 'wave';
}

export const pitchContour: ExerciseLogic<ContourQuestion, ContourShape> = {
  id: 'pitch.contour',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [
    ...SHORT_SHAPES.map((s) => contourItem('short', s)),
    ...LONG_SHAPES.map((s) => contourItem('long', s)),
  ],
  isItem: (item) => parseContourItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { length, shape } = requireContour(item);
    const voice = pickVoice(config, rng);
    const notes = length === 'short' ? 3 : rng.int(4, 5);
    const signs = stepSigns(shape, notes, rng);
    const sizes = signs.map(() => rng.int(1, 4));
    // Höchsten und tiefsten Punkt relativ zum Start bestimmen, dann in den Umfang legen.
    let cur = 0;
    let lo = 0;
    let hi = 0;
    const rel = [0];
    signs.forEach((sign, i) => {
      cur += sign * (sizes[i] ?? 1);
      rel.push(cur);
      lo = Math.min(lo, cur);
      hi = Math.max(hi, cur);
    });
    const range = rangeFor(config.register, voice);
    const top = Math.max(range.low - lo, range.high - hi);
    const start = rng.int(range.low - lo, top);
    return { item, voice, shape, pitches: rel.map((r) => start + r) };
  },

  example(item) {
    const { length, shape } = requireContour(item);
    const notes = length === 'short' ? 3 : 5;
    let cur = 64;
    const pitches = [cur];
    for (const sign of stepSigns(shape, notes, null)) {
      cur += sign * 2;
      pitches.push(cur);
    }
    return { item, voice: 'piano', shape, pitches };
  },

  choices(config, q) {
    const { length } = requireContour(q.item);
    const present = new Set(
      (config.answerItems ?? config.items)
        .map(parseContourItem)
        .filter((p) => p !== null && p.length === length)
        .map((p) => p?.shape),
    );
    present.add(q.shape);
    return SHAPES[length].filter((s) => present.has(s));
  },

  solution: (q) => q.shape,

  evaluate(q, answer) {
    const correct = answer === q.shape;
    const { length } = requireContour(q.item);
    const given = contourItem(length, answer);
    return correct || !SHAPES[length].includes(answer)
      ? { correct, score: correct ? 1 : 0 }
      : { correct, score: 0, confusion: { expected: q.item, given } };
  },

  playback: (q) => ({
    main: sequenceMusical(q.pitches, 1),
    reference: toneMusical(q.pitches[0] ?? 60, 1.5),
    canArpeggiate: false,
    tempo: 100,
  }),

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseContourItem(a);
    const y = parseContourItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    const close: Record<string, number> = {
      'arch|valley': 0.7,
      'arch|wave': 0.6,
      'valley|wave': 0.6,
      'down|up': 0.5,
    };
    const key = [x.shape, y.shape].sort().join('|');
    const base = x.shape === y.shape ? 0.8 : (close[key] ?? 0.3);
    return x.length === y.length ? base : base * 0.8;
  },

  rtThresholdMs: (q) => (q.pitches.length > 3 ? 4000 : 3000),
};
