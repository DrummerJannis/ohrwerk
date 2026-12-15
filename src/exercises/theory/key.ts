import { appendMusical, chordMusical, sequenceMusical, type Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { chordNotes } from '@/theory/chords';
import { keySignature, relativeKey, type KeyRef, type Mode } from '@/theory/keys';
import { spelledScore, type Score } from '@/theory/notation';
import { midiOf, parsePitchClass, withOctave, type PitchClass } from '@/theory/pitch';
import { scaleNotes } from '@/theory/scales';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/**
 * Tonarten und Vorzeichen (Kurs „Musiklehre“, Einheiten 12 und 13):
 * - `tkey:read:<Dur-Grundton>`: Vorzeichnung lesen → Dur-Tonart
 * - `tkey:count:<Dur-Grundton>`: Wie viele Vorzeichen hat …-Dur?
 * - `tkey:minor:<Moll-Grundton>`: Vorzeichnung lesen → Moll-Tonart
 * - `tkey:relative:<Dur-Grundton>`: Paralleltonart (Moll) zu …-Dur
 * - `tkey:relativeMajor:<Moll-Grundton>`: Paralleltonart (Dur) zu …-Moll
 */
export type TheoryKeyKind = 'read' | 'count' | 'minor' | 'relative' | 'relativeMajor';

/** Dur- und Molltonarten nach Vorzeichen −7 … +7 (Quintenzirkel). */
export const MAJOR_CIRCLE: readonly PitchClass[] = [
  'Cb',
  'Gb',
  'Db',
  'Ab',
  'Eb',
  'Bb',
  'F',
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
];
export const MINOR_CIRCLE: readonly PitchClass[] = [
  'Ab',
  'Eb',
  'Bb',
  'F',
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
  'G#',
  'D#',
  'A#',
];

const KINDS: readonly TheoryKeyKind[] = ['read', 'count', 'minor', 'relative', 'relativeMajor'];

/** Welche Tonart die Frage nennt (bzw. zeigt). */
export function keyModeOf(kind: TheoryKeyKind): Mode {
  return kind === 'minor' || kind === 'relativeMajor' ? 'minor' : 'major';
}

export interface TheoryKeyQuestion extends BaseQuestion {
  kind: TheoryKeyKind;
  key: KeyRef;
  signature: number;
  /** Antwortwerte: Grundtöne (Lesen, Parallelen) oder Vorzeichenzahlen (Zählen). */
  options: string[];
}

export function theoryKeyItem(kind: TheoryKeyKind, tonic: PitchClass): ItemKey {
  return `tkey:${kind}:${tonic}`;
}

export function parseTheoryKeyItem(item: ItemKey): { kind: TheoryKeyKind; key: KeyRef } | null {
  const [prefix, kind, tonic, extra] = item.split(':');
  if (prefix !== 'tkey' || tonic === undefined || extra !== undefined) return null;
  if (!KINDS.includes(kind as TheoryKeyKind)) return null;
  const k = kind as TheoryKeyKind;
  const mode = keyModeOf(k);
  const circle = mode === 'major' ? MAJOR_CIRCLE : MINOR_CIRCLE;
  if (!circle.includes(tonic)) return null;
  return { kind: k, key: { tonic, mode } };
}

/** Index im Quintenzirkel (0 = sieben Bs, 7 = ohne Vorzeichen, 14 = sieben Kreuze). */
function circleIndex(key: KeyRef): number {
  return keySignature(key) + 7;
}

/** Nachbarn im Quintenzirkel als Ablenker, die richtige Antwort immer dabei, nach Vorzeichen sortiert. */
function circleOptions(circle: readonly PitchClass[], index: number, rng: Rng): PitchClass[] {
  const picks = new Set<number>([index]);
  // Nah zuerst (zufällig), am Rand des Zirkels weiter weg.
  for (const step of [...rng.shuffle([-1, 1, -2, 2, -3, 3]), -4, 4, -5, 5]) {
    if (picks.size >= 5) break;
    const at = index + step;
    if (at >= 0 && at < circle.length) picks.add(at);
  }
  return [...picks].sort((a, b) => a - b).map((i) => circle[i] ?? 'C');
}

function countOptions(signature: number, rng: Rng): string[] {
  const values = new Set<number>([signature]);
  if (signature !== 0) values.add(-signature);
  for (const step of rng.shuffle([-1, 1, -2, 2])) {
    if (values.size >= 4) break;
    const v = signature + step;
    if (Math.abs(v) <= 7) values.add(v);
  }
  return [...values].sort((a, b) => a - b).map(String);
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null): TheoryKeyQuestion {
  const parsed = parseTheoryKeyItem(item);
  if (!parsed) throw new Error(`Keine Tonart-Karte: ${item}`);
  const { kind, key } = parsed;
  const signature = keySignature(key);
  const voice = config ? pickVoice(config, rng) : 'piano';
  let options: string[];
  switch (kind) {
    case 'read':
      options = circleOptions(MAJOR_CIRCLE, circleIndex(key), rng);
      break;
    case 'minor':
      options = circleOptions(MINOR_CIRCLE, circleIndex(key), rng);
      break;
    case 'count':
      options = countOptions(signature, rng);
      break;
    case 'relative':
    case 'relativeMajor':
      options = relativeOptions(key, rng);
      break;
  }
  return { item, voice, kind, key, signature, options };
}

/** Parallele: richtige Tonart, Nachbarn im Zirkel und die gleichnamige Tonart (C-Dur ↔ c-Moll). */
function relativeOptions(key: KeyRef, rng: Rng): PitchClass[] {
  const target = relativeKey(key);
  const circle = target.mode === 'major' ? MAJOR_CIRCLE : MINOR_CIRCLE;
  const at = circleIndex(target);
  let options = circleOptions(circle, at, rng);
  const parallel = parsePitchClass(key.tonic).pc;
  if (circle.includes(parallel) && !options.includes(parallel)) {
    const farthest = options
      .filter((t) => t !== target.tonic)
      .sort((a, b) => Math.abs(circle.indexOf(b) - at) - Math.abs(circle.indexOf(a) - at))[0];
    options = [...options.filter((t) => t !== farthest), parallel];
  }
  return [...options].sort((a, b) => circle.indexOf(a) - circle.indexOf(b));
}

/** Tonleiter aufwärts und der Tonika-Dreiklang (Hörbeispiel jeder Frage). */
export function keyMusical(key: KeyRef): Musical {
  const octave = midiOf(withOctave(key.tonic, 4)) > 66 ? 3 : 4;
  const tonic = withOctave(key.tonic, octave);
  const scale = scaleNotes(tonic, key.mode === 'major' ? 'dur' : 'moll').map(midiOf);
  const chord = chordNotes(tonic, key.mode === 'major' ? 'dur' : 'moll').map(midiOf);
  return appendMusical(sequenceMusical(scale, 0.5), chordMusical(chord, 2));
}

/** Gefragte Antwort. */
function answerOf(q: TheoryKeyQuestion): string {
  switch (q.kind) {
    case 'read':
    case 'minor':
      return parsePitchClass(q.key.tonic).pc;
    case 'count':
      return String(q.signature);
    case 'relative':
    case 'relativeMajor':
      return relativeKey(q.key).tonic;
  }
}

/** Die Tonart, auf die eine Antwort zeigt (zum Anhören). */
export function answeredKey(q: TheoryKeyQuestion, answer: string): KeyRef | null {
  if (q.kind === 'count') return null;
  const mode: Mode = q.kind === 'read' || q.kind === 'relativeMajor' ? 'major' : 'minor';
  const circle = mode === 'major' ? MAJOR_CIRCLE : MINOR_CIRCLE;
  return circle.includes(answer) ? { tonic: answer, mode } : null;
}

export const theoryKey: ExerciseLogic<TheoryKeyQuestion, string> = {
  id: 'theory.key',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () =>
    KINDS.flatMap((kind) =>
      (keyModeOf(kind) === 'major' ? MAJOR_CIRCLE : MINOR_CIRCLE).map((t) =>
        theoryKeyItem(kind, t),
      ),
    ),
  isItem: (item) => parseTheoryKeyItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(12), null);
  },

  choices: (_config, q) => q.options,
  solution: answerOf,

  evaluate(q, answer) {
    const correct = answer === answerOf(q);
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: keyMusical(q.key),
    canArpeggiate: false,
    tempo: 100,
    autoPlay: false,
  }),

  answerPlayback(q, answer) {
    const key = answeredKey(q, answer);
    return key ? keyMusical(key) : null;
  },

  notation: (q): Score | null =>
    q.kind === 'read' || q.kind === 'minor'
      ? spelledScore('treble', [[]], { signature: q.signature, end: 'none' })
      : null,

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseTheoryKeyItem(a);
    const y = parseTheoryKeyItem(b);
    if (!x || !y) return 0;
    const distance = Math.abs(keySignature(x.key) - keySignature(y.key));
    const base = x.kind === y.kind ? 1 : 0.4;
    return base * (distance === 0 ? 0.6 : Math.max(0.1, 0.8 - distance * 0.15));
  },

  rtThresholdMs: () => 6000,
};
