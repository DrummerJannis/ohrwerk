import { appendMusical, chordMusical, sequenceMusical, type Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef } from '@/theory/keys';
import { nearestNote, midiOf, parsePitchClass } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/** Tonräume: vorerst der Fünftonraum in Dur (Stufen 1–5). */
export const MELODY_RANGES = ['penta'] as const;
export type MelodyRange = (typeof MELODY_RANGES)[number];

export const MELODY_LENGTHS = [2, 3, 4, 5, 6] as const;
export type MelodyLength = (typeof MELODY_LENGTHS)[number];

/** Halbtöne der Stufen 1–5 über dem Grundton. */
const PENTACHORD = [0, 2, 4, 5, 7] as const;

/** Karte: `bymel:penta:3` = Melodie aus drei Tönen im Fünftonraum, der erste ist vorgegeben. */
export function melodyItem(range: MelodyRange, length: MelodyLength): ItemKey {
  return `bymel:${range}:${String(length)}`;
}

export function parseMelodyItem(
  item: ItemKey,
): { range: MelodyRange; length: MelodyLength } | null {
  const [kind, range, raw, rest] = item.split(':');
  if (kind !== 'bymel' || rest !== undefined) return null;
  if (!(MELODY_RANGES as readonly string[]).includes(range ?? '')) return null;
  const length = Number(raw);
  if (!(MELODY_LENGTHS as readonly number[]).includes(length)) return null;
  return { range: range as MelodyRange, length: length as MelodyLength };
}

function requireItem(item: ItemKey): { range: MelodyRange; length: MelodyLength } {
  const parsed = parseMelodyItem(item);
  if (!parsed) throw new Error(`Keine Melodie-Karte: ${item}`);
  return parsed;
}

/**
 * Stufen (0–4 = 1–5) einer Melodie. Zwei Töne: vom Grundton zu einer anderen Stufe.
 * Drei Töne: Schritte und Terzen, Start und Ende auf 1, 3 oder 5. Ab vier Tönen auch
 * Quartsprünge. Nie zweimal derselbe Ton hintereinander.
 */
export function melodyDegrees(rng: Rng, length: MelodyLength): number[] {
  if (length === 2) return [0, rng.pick([1, 2, 3, 4])];
  const moves = length === 3 ? [-2, -1, -1, 1, 1, 2] : [-3, -2, -1, -1, 1, 1, 2, 3];
  for (let attempt = 0; attempt < 200; attempt++) {
    const degrees = [rng.pick([0, 0, 2, 4])];
    while (degrees.length < length) {
      const prev = degrees.at(-1) ?? 0;
      const options = moves.map((m) => prev + m).filter((d) => d >= 0 && d <= 4);
      degrees.push(rng.pick(options));
    }
    const last = degrees.at(-1) ?? 0;
    if ([0, 2, 4].includes(last)) return degrees;
  }
  throw new Error(`Keine Melodie mit ${String(length)} Tönen`);
}

export interface MelodyQuestion extends BaseQuestion {
  key: KeyRef;
  /** Grundton als MIDI. */
  tonic: number;
  /** Stufen 1–5 der Melodie. */
  degrees: number[];
  /** Alle Töne; der erste ist vorgegeben. */
  notes: number[];
}

/** Tonarten bis zu `keys` Vorzeichen (Parameter `keys`, Standard 1: C, G, F). */
function maxAccidentals(config: ExerciseConfig): number {
  const value = config.params?.keys;
  return typeof value === 'number' ? value : 1;
}

function build(rng: Rng, key: KeyRef, length: MelodyLength) {
  // Grundton zwischen f und e¹, damit die Quinte darüber bequem liegt.
  const tonic = nearestNote(parsePitchClass(key.tonic).pc, 58.5);
  const tonicMidi = midiOf(tonic);
  const degrees = melodyDegrees(rng, length);
  return {
    key,
    tonic: tonicMidi,
    degrees: degrees.map((d) => d + 1),
    notes: degrees.map((d) => tonicMidi + (PENTACHORD[d] ?? 0)),
  };
}

/** Tonika-Dreiklang als kurzer Vorspann: so steht die Tonart fest. */
function tonicChord(tonic: number): Musical {
  const chord = chordMusical([tonic - 12, tonic, tonic + 4, tonic + 7], 1.5);
  return { notes: chord.notes.map((n) => ({ ...n, vel: 0.55 })), length: 2.5 };
}

/** Melodie in Vierteln; der letzte Ton klingt länger. */
function melodyMusical(notes: readonly number[]): Musical {
  const melody = sequenceMusical(notes, 1);
  const last = melody.notes.at(-1);
  if (last) last.beats = 2;
  return melody;
}

/**
 * Nach Gehör spielen: Eine kurze Melodie erklingt (beim ersten Mal nach dem Tonika-Dreiklang).
 * Der erste Ton ist auf der Klaviatur markiert, die übrigen spielst du der Reihe nach nach.
 */
export const byEarMelody: ExerciseLogic<MelodyQuestion, number[]> = {
  id: 'byEar.melody',
  answerMode: 'melody',
  supportsHearing: false,

  allItems: () => MELODY_RANGES.flatMap((r) => MELODY_LENGTHS.map((n) => melodyItem(r, n))),
  isItem: (item) => parseMelodyItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { length } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = rng.pick(keysUpTo(maxAccidentals(config), 'major'));
    return { item, voice, ...build(rng, key, length) };
  },

  example(item) {
    const { length } = requireItem(item);
    return { item, voice: 'piano', ...build(createRng(4), { tonic: 'C', mode: 'major' }, length) };
  },

  choices: () => [],

  solution: (q) => q.notes.slice(1),

  evaluate(q, answer) {
    const expected = q.notes.slice(1);
    const right = expected.filter((n, i) => answer[i] === n).length;
    const correct = right === expected.length && answer.length === expected.length;
    return { correct, score: expected.length > 0 ? right / expected.length : 1 };
  },

  playback(q) {
    return {
      main: melodyMusical(q.notes),
      prelude: tonicChord(q.tonic),
      reference: tonicChord(q.tonic),
      canArpeggiate: false,
      tempo: 84,
    };
  },

  answerPlayback(q, answer) {
    if (!Array.isArray(answer) || answer.length === 0) return null;
    return melodyMusical([q.notes[0] ?? q.tonic, ...answer]);
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseMelodyItem(a);
    const y = parseMelodyItem(b);
    if (!x || !y) return 0;
    return Math.max(0, 1 - Math.abs(x.length - y.length) * 0.25);
  },

  rtThresholdMs: (q) => 2000 + 1500 * (q.notes.length - 1),
};

/** Für Tests und Lernhefte: Musik inklusive Vorspann. */
export function melodyWithChord(q: MelodyQuestion): Musical {
  return appendMusical(tonicChord(q.tonic), melodyMusical(q.notes));
}
