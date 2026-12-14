import { chordMusical } from '@/audio/plan';
import {
  intervalSemitones,
  placeAt,
  placeVoicing,
  voicingShape,
  type Voice,
} from '@/generators/voicing';
import { chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import type { NoteName } from '@/theory/pitch';
import { listParam, pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { placementRanges } from './items';

/** Welche Stimme gefragt ist: der tiefste (Bass) oder der höchste Ton (Oberstimme). */
export type OuterPosition = 'bass' | 'top';
/** Akkordton: Grundton, Terz, Quinte. */
export type ChordDegree = 1 | 3 | 5;

export const OUTER_POSITIONS: readonly OuterPosition[] = ['bass', 'top'];
export const CHORD_DEGREES: readonly ChordDegree[] = [1, 3, 5];

/** Karte „Außenstimme“, z. B. `outer:top:3` (Terz liegt oben). */
export function outerItem(position: OuterPosition, degree: ChordDegree): ItemKey {
  return `outer:${position}:${String(degree)}`;
}

export function outerItems(position: OuterPosition): ItemKey[] {
  return CHORD_DEGREES.map((d) => outerItem(position, d));
}

export function parseOuterItem(
  item: ItemKey,
): { position: OuterPosition; degree: ChordDegree } | null {
  const [kind, position, degreeText, rest] = item.split(':');
  if (kind !== 'outer' || rest !== undefined) return null;
  if (position !== 'bass' && position !== 'top') return null;
  const degree = Number(degreeText);
  if (degree !== 1 && degree !== 3 && degree !== 5) return null;
  return { position, degree };
}

export interface OuterVoiceQuestion extends BaseQuestion {
  type: ChordTypeId;
  root: NoteName;
  position: OuterPosition;
  bass: ChordDegree;
  top: ChordDegree;
  notes: NoteName[];
  pitches: number[];
}

const TRIAD_TYPES: readonly ChordTypeId[] = ['dur', 'moll', 'verm', 'uebm'];

function triadTypes(config: ExerciseConfig): readonly ChordTypeId[] {
  const listed = (listParam(config, 'types') ?? [])
    .filter(isChordTypeId)
    .filter((t) => TRIAD_TYPES.includes(t));
  return listed.length > 0 ? listed : ['dur', 'moll'];
}

/** Umkehrung der engen Lage, bei der dieser Akkordton oben liegt. */
const INVERSION_FOR_TOP: Record<ChordDegree, number> = { 5: 0, 1: 1, 3: 2 };
const DEGREE_INDEX: Record<ChordDegree, number> = { 1: 0, 3: 1, 5: 2 };

/**
 * Vierstimmiger Satz: drei Oberstimmen in enger Lage (mit `top` oben), darunter der Bass
 * mit `bass`, mindestens eine kleine Terz Abstand.
 */
export function outerVoicing(type: ChordTypeId, bass: ChordDegree, top: ChordDegree): Voice[] {
  const upper = voicingShape(type, 'close', INVERSION_FOR_TOP[top]).map((v) => ({
    ...v,
    octave: v.octave + 1,
  }));
  const lowestUpper = Math.min(...upper.map((v) => intervalSemitones(v.interval) + 12 * v.octave));
  const interval = chordType(type).intervals[DEGREE_INDEX[bass]] ?? '1P';
  const octave = Math.floor((lowestUpper - 3 - intervalSemitones(interval)) / 12);
  return [{ interval, octave }, ...upper];
}

function requireItem(item: ItemKey) {
  const parsed = parseOuterItem(item);
  if (!parsed) throw new Error(`Keine Außenstimmen-Karte: ${item}`);
  return parsed;
}

/**
 * Bass und Oberstimme: Welcher Akkordton liegt unten bzw. oben?
 * Die Karte bestimmt Stimme und Antwort, die andere Außenstimme ist zufällig.
 */
export const chordOuterVoice: ExerciseLogic<OuterVoiceQuestion, ItemKey> = {
  id: 'chord.outerVoice',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...outerItems('bass'), ...outerItems('top')],
  isItem: (item) => parseOuterItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { position, degree } = requireItem(item);
    const voice = pickVoice(config, rng);
    const type = rng.pick(triadTypes(config));
    const other = rng.pick(CHORD_DEGREES);
    const bass = position === 'bass' ? degree : other;
    const top = position === 'top' ? degree : other;
    const placed = placeVoicing(
      rng,
      placementRanges(config.register, voice),
      outerVoicing(type, bass, top),
    );
    return { item, voice, type, position, bass, top, ...placed };
  },

  example(item) {
    const { position, degree } = requireItem(item);
    const bass = position === 'bass' ? degree : 1;
    const top = position === 'top' ? degree : 1;
    const placed = placeAt('C3', outerVoicing('dur', bass, top));
    return { item, voice: 'piano', type: 'dur', position, bass, top, ...placed };
  },

  choices(config: ExerciseConfig, q) {
    return (config.answerItems ?? config.items)
      .map((item) => ({ item, parsed: parseOuterItem(item) }))
      .filter(({ parsed }) => parsed?.position === q.position)
      .sort((a, b) => (a.parsed?.degree ?? 0) - (b.parsed?.degree ?? 0))
      .map(({ item }) => item);
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseOuterItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    return { main: chordMusical(q.pitches, 3), canArpeggiate: true, tempo: 90 };
  },

  answerPlayback(q, answer) {
    const parsed = parseOuterItem(answer);
    if (parsed?.position !== q.position) return null;
    const bass = q.position === 'bass' ? parsed.degree : q.bass;
    const top = q.position === 'top' ? parsed.degree : q.top;
    const pitches = placeAt(q.root, outerVoicing(q.type, bass, top)).pitches;
    return pitches.every((p) => p >= 21 && p <= 108) ? chordMusical(pitches, 3) : null;
  },

  similarity(a, b) {
    const x = parseOuterItem(a);
    const y = parseOuterItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    return x.position === y.position ? 0.5 : 0.2;
  },

  rtThresholdMs: () => 4000,
};
