import { intervalMusical, type Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { describeInterval } from '@/theory/intervals';
import { clefFor, spelledScore, type Score } from '@/theory/notation';
import {
  midiOf,
  noteAtOrAbove,
  parseNote,
  pitchClassOf,
  transpose,
  type NoteName,
  type PitchClass,
} from '@/theory/pitch';
import { letterSteps } from '@/theory/spelling';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { maxAccidentals, pitchClassOptions, randomSpelled, sameSpelling } from './spelled';

/**
 * Intervalle im Notenbild (Kurs „Musiklehre“, Einheiten 10, 11 und 16):
 * - `tint:size:<2–8>`: Größe zählen (Sekunde bis Oktave), nur Stammtöne
 * - `tint:name:<Intervall>`: genau benennen, z. B. `3m` (kleine Terz), `4A` (übermäßige Quarte)
 * - `tint:build:<Intervall>`: über einem Ton bilden („Welcher Ton liegt eine große Terz über E?“)
 * Intervalle in tonal-Schreibweise; Qualität P/M/m/A/d.
 */
export type TheoryIntervalKind = 'size' | 'name' | 'build';

/** Rein, groß, klein (und der Tritonus, der zwischen Stammtönen vorkommt). */
export const STANDARD_INTERVALS = [
  '2m',
  '2M',
  '3m',
  '3M',
  '4P',
  '4A',
  '5d',
  '5P',
  '6m',
  '6M',
  '7m',
  '7M',
  '8P',
] as const;

/** Übermäßig und vermindert (Einheit 16). */
export const ALTERED_INTERVALS = ['1A', '2A', '3d', '4d', '5A', '6A', '7d', '8d'] as const;

const ALL_NAMES: readonly string[] = [...STANDARD_INTERVALS, ...ALTERED_INTERVALS];
const SIZES = [2, 3, 4, 5, 6, 7, 8] as const;

export interface TheoryIntervalQuestion extends BaseQuestion {
  kind: TheoryIntervalKind;
  /** Größe (`size`) oder Intervall (`name`, `build`). */
  code: string;
  low: NoteName;
  high: NoteName;
  harmonic: boolean;
  /** Antwortmöglichkeiten bei `build` (Tonklassen). */
  options: PitchClass[];
}

export function theoryIntervalItem(kind: TheoryIntervalKind, code: string): ItemKey {
  return `tint:${kind}:${code}`;
}

export function parseTheoryIntervalItem(
  item: ItemKey,
): { kind: TheoryIntervalKind; code: string } | null {
  const [prefix, kind, code, extra] = item.split(':');
  if (prefix !== 'tint' || code === undefined || extra !== undefined) return null;
  if (kind === 'size') return SIZES.some((n) => String(n) === code) ? { kind, code } : null;
  if (kind === 'name' || kind === 'build') return ALL_NAMES.includes(code) ? { kind, code } : null;
  return null;
}

/** Sortierung nach Intervallzahl, dann Halbtönen (für Antwortknöpfe). */
export function sortIntervals(codes: readonly string[]): string[] {
  return [...codes].sort((a, b) => {
    const x = describeInterval(a);
    const y = describeInterval(b);
    return x.number - y.number || x.semitones - y.semitones;
  });
}

/** Unterer Ton: Violinschlüssel c¹–a¹ oder Bassschlüssel F–d (Oktave bleibt im System). */
function lowRange(rng: Rng): { low: number; high: number } {
  return rng.chance(0.65) ? { low: 60, high: 69 } : { low: 41, high: 50 };
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null): TheoryIntervalQuestion {
  const key = parseTheoryIntervalItem(item);
  if (!key) throw new Error(`Keine Intervall-Karte: ${item}`);
  const voice = config ? pickVoice(config, rng) : 'piano';
  const harmonic = rng.chance(0.5);
  const range = lowRange(rng);

  if (key.kind === 'size') {
    const steps = Number(key.code) - 1;
    const low = randomSpelled(rng, range.low, range.high, 0);
    const { letter, oct } = parseNote(low);
    const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const index = letters.indexOf(letter) + steps;
    const high = `${letters[index % 7] ?? 'C'}${String(oct + Math.floor(index / 7))}`;
    return { item, voice, kind: 'size', code: key.code, low, high, harmonic, options: [] };
  }

  // Möglichst ohne Doppelvorzeichen; bei Einheit 16 sind sie selten erlaubt.
  const limit = ALTERED_INTERVALS.includes(key.code as (typeof ALTERED_INTERVALS)[number]) ? 2 : 1;
  let low = 'C4';
  let high = transpose(low, key.code);
  for (let attempt = 0; attempt < 60; attempt++) {
    low = randomSpelled(rng, range.low, range.high, 1);
    high = transpose(low, key.code);
    const allowed = attempt < 40 ? 1 : limit;
    if (maxAccidentals([low, high]) <= allowed) break;
  }
  const options = key.kind === 'build' ? pitchClassOptions(pitchClassOf(high), rng) : [];
  return { item, voice, kind: key.kind, code: key.code, low, high, harmonic, options };
}

function intervalScore(q: TheoryIntervalQuestion): Score {
  const clef = clefFor([q.low, q.high]);
  if (q.kind === 'build') return spelledScore(clef, [[{ names: [q.low] }]], { end: 'none' });
  const events = q.harmonic
    ? [{ names: [q.low, q.high] }]
    : [{ names: [q.low] }, { names: [q.high] }];
  return spelledScore(clef, [events], { end: 'none' });
}

function playInterval(low: NoteName, high: NoteName, harmonic: boolean): Musical {
  return intervalMusical(midiOf(low), midiOf(high), harmonic ? 'harmonic' : 'up');
}

/** Wählbare Antworten der Lektion (gleiche Art wie die Frage). */
function lessonCodes(config: ExerciseConfig, kind: TheoryIntervalKind): string[] {
  const codes = (config.answerItems ?? config.items)
    .map(parseTheoryIntervalItem)
    .filter((k) => k !== null && (k.kind === kind || (kind !== 'size' && k.kind !== 'size')))
    .map((k) => k?.code ?? '');
  return [...new Set(codes)];
}

export const theoryInterval: ExerciseLogic<TheoryIntervalQuestion, string> = {
  id: 'theory.interval',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => [
    ...SIZES.map((n) => theoryIntervalItem('size', String(n))),
    ...ALL_NAMES.map((c) => theoryIntervalItem('name', c)),
    ...ALL_NAMES.map((c) => theoryIntervalItem('build', c)),
  ],
  isItem: (item) => parseTheoryIntervalItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(11), null);
  },

  choices(config, q) {
    if (q.kind === 'build') return q.options;
    if (q.kind === 'size') {
      const sizes = lessonCodes(config, 'size').map(Number);
      return (sizes.length >= 2 ? sizes : [...SIZES]).sort((a, b) => a - b).map(String);
    }
    const codes = lessonCodes(config, 'name');
    return sortIntervals(codes.includes(q.code) ? codes : [...codes, q.code]);
  },

  solution: (q) => (q.kind === 'build' ? pitchClassOf(q.high) : q.code),

  evaluate(q, answer) {
    // Beim Bilden zählt die Schreibweise: Gis ist nicht As.
    const correct =
      q.kind === 'build' ? sameSpelling(answer, pitchClassOf(q.high)) : answer === q.code;
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: playInterval(q.low, q.high, q.harmonic),
    canArpeggiate: false,
    tempo: 80,
    autoPlay: false,
  }),

  answerPlayback(q, answer) {
    try {
      if (q.kind === 'build') {
        const high = noteAtOrAbove(answer, midiOf(q.low) + 1);
        return playInterval(q.low, high, q.harmonic);
      }
      if (q.kind === 'name') return playInterval(q.low, transpose(q.low, answer), q.harmonic);
    } catch {
      return null;
    }
    return null;
  },

  notation: intervalScore,

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseTheoryIntervalItem(a);
    const y = parseTheoryIntervalItem(b);
    if (!x || !y) return 0;
    if (x.kind === 'size' || y.kind === 'size') {
      if (x.kind !== y.kind) return 0.1;
      return Math.max(0.1, 1 - Math.abs(Number(x.code) - Number(y.code)) * 0.3);
    }
    const p = describeInterval(x.code);
    const r = describeInterval(y.code);
    if (p.semitones === r.semitones) return 0.85;
    if (p.number === r.number) return 0.75;
    return Math.abs(p.semitones - r.semitones) === 1 ? 0.4 : 0.15;
  },

  rtThresholdMs: (q) => (q.kind === 'size' ? 5000 : 8000),
};

/** Für Beschriftungen: Stammton-Abstand + 1 = Intervallzahl. */
export function intervalNumber(q: TheoryIntervalQuestion): number {
  return letterSteps(q.low, q.high) + 1;
}
