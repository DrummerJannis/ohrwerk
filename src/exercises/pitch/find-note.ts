import { toneMusical } from '@/audio/plan';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { parseIntPart, twoTones } from './shared';

/**
 * Ton finden: Erst erklingt das C als Bezug, dann ein Ton, den du auf der Klaviatur suchst.
 * - `find:<midi>`: ein bestimmter Ton zwischen c¹ (60) und c² (72), Bezug c¹.
 * - `find:oct:<n>`: ein beliebiger Ton der Oktave n (2, 3, 5 oder 6), Bezug das C dieser Oktave.
 * - `find:free`: Bezug ist ein beliebiger Ton, gesucht ein Ton bis eine Oktave darüber oder darunter
 *   (Meisterschaft, D-128).
 */
export const FIND_LOW = 60;
export const FIND_HIGH = 72;
export const FIND_OCTAVES = [2, 3, 5, 6] as const;
export type FindOctave = (typeof FIND_OCTAVES)[number];

export type FindKey =
  { kind: 'note'; midi: number } | { kind: 'octave'; octave: FindOctave } | { kind: 'free' };

export const FIND_FREE: ItemKey = 'find:free';
/** Lage des freien Bezugstons. */
const FREE_LOW = 48;
const FREE_HIGH = 76;

export function findItem(midi: number): ItemKey {
  return `find:${String(midi)}`;
}

export function findOctaveItem(octave: FindOctave): ItemKey {
  return `find:oct:${String(octave)}`;
}

export function parseFindItem(item: ItemKey): FindKey | null {
  const parts = item.split(':');
  if (parts[0] !== 'find') return null;
  if (parts[1] === 'free') return parts.length === 2 ? { kind: 'free' } : null;
  if (parts[1] === 'oct') {
    const octave = parseIntPart(parts[2]);
    return parts.length === 3 && (FIND_OCTAVES as readonly number[]).includes(octave ?? -1)
      ? { kind: 'octave', octave: octave as FindOctave }
      : null;
  }
  const midi = parseIntPart(parts[1]);
  return parts.length === 2 && midi !== null && midi >= FIND_LOW && midi <= FIND_HIGH
    ? { kind: 'note', midi }
    : null;
}

export interface FindNoteQuestion extends BaseQuestion {
  /** Bezugston: das C, bei `find:free` ein beliebiger Ton. */
  reference: number;
  target: number;
}

function requireFind(item: ItemKey): FindKey {
  const key = parseFindItem(item);
  if (!key) throw new Error(`Keine Ton-finden-Karte: ${item}`);
  return key;
}

/** C der Oktave in wissenschaftlicher Zählung (C4 = 60). */
export function cOfOctave(octave: number): number {
  return 12 * (octave + 1);
}

export const pitchFindNote: ExerciseLogic<FindNoteQuestion, number> = {
  id: 'pitch.findNote',
  answerMode: 'keyboard',
  supportsHearing: true,

  allItems: () => [
    ...Array.from({ length: FIND_HIGH - FIND_LOW + 1 }, (_, i) => findItem(FIND_LOW + i)),
    ...FIND_OCTAVES.map(findOctaveItem),
    FIND_FREE,
  ],
  isItem: (item) => parseFindItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const key = requireFind(item);
    const voice = pickVoice(config, rng);
    if (key.kind === 'note') return { item, voice, reference: FIND_LOW, target: key.midi };
    if (key.kind === 'free') {
      const reference = rng.int(FREE_LOW, FREE_HIGH);
      let target = reference;
      while (target === reference) target = reference + rng.int(-12, 12);
      return { item, voice, reference, target };
    }
    const reference = cOfOctave(key.octave);
    return { item, voice, reference, target: reference + rng.int(0, 12) };
  },

  example(item) {
    const key = requireFind(item);
    if (key.kind === 'note') return { item, voice: 'piano', reference: FIND_LOW, target: key.midi };
    if (key.kind === 'free') return { item, voice: 'piano', reference: 64, target: 57 };
    const reference = cOfOctave(key.octave);
    return { item, voice: 'piano', reference, target: reference + 7 };
  },

  choices: () => [],

  solution: (q) => q.target,

  evaluate(q, answer) {
    const correct = answer === q.target;
    if (correct) return { correct, score: 1 };
    const given = findItem(answer);
    return requireFind(q.item).kind === 'note' && parseFindItem(given)
      ? { correct, score: 0, confusion: { expected: q.item, given } }
      : { correct, score: 0 };
  },

  playback: (q) => ({
    main: twoTones(q.reference, q.target, 1.5, 0.75),
    reference: toneMusical(q.reference, 1.5),
    canArpeggiate: false,
    tempo: 90,
  }),

  answerPlayback: (q, answer) => twoTones(q.reference, answer, 1.5, 0.75),

  similarity(a, b) {
    const x = parseFindItem(a);
    const y = parseFindItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.kind === 'note' && y.kind === 'note') {
      return Math.max(0, 1 - Math.abs(x.midi - y.midi) / 12);
    }
    return 0.3;
  },

  rtThresholdMs: () => 6000,
};
