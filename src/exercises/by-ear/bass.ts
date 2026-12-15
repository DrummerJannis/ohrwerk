import { generateProgression } from '@/generators/progression';
import { createRng, type Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef } from '@/theory/keys';
import { midiOf, nearestNote, parsePitchClass } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { accompaniment, chroma, rootsInBass } from './accompany';
import type { SongChord } from './songs';

/** Akkordvorräte der Basslinien. */
export const BASS_SETS = {
  tdom: ['I', 'V'],
  tsd: ['I', 'IV', 'V'],
  pop: ['I', 'IV', 'V', 'vi'],
} as const satisfies Record<string, readonly string[]>;
export type BassSetId = keyof typeof BASS_SETS;

export const BASS_LENGTHS = [4, 8] as const;
export type BassLength = (typeof BASS_LENGTHS)[number];

/** Karte: `bybass:tsd:4` = vier Akkorde aus I, IV und V, Grundtöne im Bass nachspielen. */
export function bassItem(set: BassSetId, length: BassLength): ItemKey {
  return `bybass:${set}:${String(length)}`;
}

export function parseBassItem(item: ItemKey): { set: BassSetId; length: BassLength } | null {
  const [prefix, set, raw, rest] = item.split(':');
  if (prefix !== 'bybass' || rest !== undefined || set === undefined) return null;
  if (!Object.hasOwn(BASS_SETS, set)) return null;
  const length = Number(raw);
  if (!(BASS_LENGTHS as readonly number[]).includes(length)) return null;
  return { set: set as BassSetId, length: length as BassLength };
}

function requireItem(item: ItemKey) {
  const parsed = parseBassItem(item);
  if (!parsed) throw new Error(`Keine Bass-Karte: ${item}`);
  return parsed;
}

export interface BassQuestion extends BaseQuestion {
  key: KeyRef;
  /** Grundton der Begleitung (Mittellage). */
  tonic: number;
  tokens: string[];
  chords: SongChord[];
  /** Grundtöne in der Basslage; der erste ist vorgegeben. */
  bass: number[];
  tempo: number;
}

function maxAccidentals(config: ExerciseConfig): number {
  const value = config.params?.keys;
  return typeof value === 'number' ? value : 1;
}

function build(rng: Rng, key: KeyRef, set: BassSetId, length: BassLength) {
  const tokens = generateProgression(rng, 'major', BASS_SETS[set], {
    length,
    style: 'pop',
    startOnTonic: true,
    // Lange Folgen enden auf der Tonika; mit nur I und V ginge das nicht ohne Wiederholung.
    endOnTonic: length === 8 && set !== 'tdom',
  });
  const beats = length === 4 ? 4 : 2;
  const chords: SongChord[] = tokens.map((token, i) => ({ token, beat: i * beats, beats }));
  const tonic = midiOf(nearestNote(parsePitchClass(key.tonic).pc, 61));
  return { key, tonic, tokens, chords, bass: rootsInBass(key, tokens, tonic), tempo: 96 };
}

/** Begleitung mit deutlichem Bass (vier Viertel je Akkord bzw. zwei bei acht Akkorden). */
export function bassMusical(q: Pick<BassQuestion, 'chords' | 'key' | 'tonic'>) {
  return accompaniment({ chords: q.chords, bar: 4 }, q.key, q.tonic, 0.32, 0.72);
}

/**
 * Basslinie nach Gehör: Akkorde aus I, IV und V (später mit vi) erklingen, du spielst die
 * Grundtöne im Bass nach. Der erste ist vorgegeben; die Oktave ist egal.
 */
export const byEarBass: ExerciseLogic<BassQuestion, number[]> = {
  id: 'byEar.bass',
  answerMode: 'melody',
  supportsHearing: false,

  allItems: () =>
    (Object.keys(BASS_SETS) as BassSetId[]).flatMap((set) =>
      BASS_LENGTHS.map((n) => bassItem(set, n)),
    ),
  isItem: (item) => parseBassItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { set, length } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = rng.pick(keysUpTo(maxAccidentals(config), 'major'));
    return { item, voice, ...build(rng, key, set, length) };
  },

  example(item) {
    const { set, length } = requireItem(item);
    return {
      item,
      voice: 'piano',
      ...build(createRng(6), { tonic: 'C', mode: 'major' }, set, length),
    };
  },

  choices: () => [],

  solution: (q) => q.bass.slice(1),

  evaluate(q, answer) {
    const expected = q.bass.slice(1);
    const given = Array.isArray(answer) ? answer : [];
    const right = expected.filter((n, i) => {
      const g = given[i];
      return g !== undefined && chroma(g) === chroma(n);
    }).length;
    return {
      correct: right === expected.length && given.length === expected.length,
      score: expected.length > 0 ? right / expected.length : 1,
    };
  },

  playback(q) {
    const tonicChord = bassMusical({ ...q, chords: [{ token: 'I', beat: 0, beats: 2 }] });
    return {
      main: bassMusical(q),
      prelude: { notes: tonicChord.notes, length: 3 },
      reference: { notes: tonicChord.notes, length: 2 },
      canArpeggiate: false,
      tempo: q.tempo,
    };
  },

  answerPlayback(q, answer) {
    if (!Array.isArray(answer) || answer.length === 0) return null;
    const roots = [q.bass[0] ?? q.tonic - 12, ...answer];
    return {
      notes: q.chords.flatMap((c, i) => {
        const pitch = roots[i];
        return pitch === undefined ? [] : [{ beat: c.beat, beats: c.beats, pitch, vel: 0.75 }];
      }),
    };
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseBassItem(a);
    const y = parseBassItem(b);
    if (!x || !y) return 0;
    return (x.set === y.set ? 0.6 : 0.3) + (x.length === y.length ? 0.2 : 0);
  },

  rtThresholdMs: (q) => 2500 + 1500 * (q.bass.length - 1),
};
