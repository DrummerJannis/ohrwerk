import { chordMusical, type Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { chordNotes, chordType, invert, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import { clefFor, spelledScore, type Score } from '@/theory/notation';
import { midiOf, pitchClassOf, withOctave, type NoteName, type PitchClass } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { maxAccidentals, randomSpelled } from './spelled';

/**
 * Akkorde im Notenbild (Kurs „Musiklehre“, Einheiten 14, 17, 18 und 21):
 * - `tchord:quality:<Typ>`: Dreiklang/Septakkord bestimmen (Dur, Moll, vermindert …)
 * - `tchord:build:<Typ>`: Akkord bilden („Welche Töne hat Es-Dur?“)
 * - `tchord:symbol:<Typ>`: Akkordsymbol lesen (Cmaj7, C7, Cm7, Cø, C°7, C7♯9 …)
 * - `tchord:inv:<triad|seventh>:<0–3>`: Umkehrung und Generalbass-Ziffer bestimmen
 */
export type TheoryChordKind = 'quality' | 'build' | 'symbol' | 'inv';
export type InversionFamily = 'triad' | 'seventh';

export const TRIAD_TYPES = ['dur', 'moll', 'verm', 'uebm'] as const;
export const SEVENTH_TYPES = ['maj7', 'dom7', 'm7', 'm7b5', 'dim7'] as const;
export const TENSION_TYPES = [
  '9',
  'maj9',
  'm9',
  '13',
  '7b9',
  '7s9',
  '7s11',
  '7b13',
  '7alt',
] as const;
const CHORD_KIND_TYPES: readonly ChordTypeId[] = [
  ...TRIAD_TYPES,
  ...SEVENTH_TYPES,
  ...TENSION_TYPES,
];

export interface TheoryChordQuestion extends BaseQuestion {
  kind: TheoryChordKind;
  type: ChordTypeId;
  root: NoteName;
  /** Gesetzte Töne von unten nach oben (bei `inv` in der Umkehrung). */
  notes: NoteName[];
  inversion: number;
  family: InversionFamily | null;
  /** Antwortmöglichkeiten bei `build` (Tonklassen mit `-` verbunden). */
  options: string[];
}

export function theoryChordItem(kind: TheoryChordKind, code: string): ItemKey {
  return `tchord:${kind}:${code}`;
}

export function inversionItem(family: InversionFamily, inversion: number): ItemKey {
  return `tchord:inv:${family}:${String(inversion)}`;
}

export type ParsedChordItem =
  | { kind: 'quality' | 'build' | 'symbol'; type: ChordTypeId }
  | { kind: 'inv'; family: InversionFamily; inversion: number };

export function parseTheoryChordItem(item: ItemKey): ParsedChordItem | null {
  const parts = item.split(':');
  if (parts[0] !== 'tchord') return null;
  const kind = parts[1];
  if (kind === 'inv') {
    const [, , family, raw, extra] = parts;
    if (extra !== undefined || (family !== 'triad' && family !== 'seventh')) return null;
    const inversion = Number(raw);
    const max = family === 'triad' ? 2 : 3;
    if (!/^\d$/.test(raw ?? '') || inversion > max) return null;
    return { kind, family, inversion };
  }
  if (kind !== 'quality' && kind !== 'build' && kind !== 'symbol') return null;
  const [, , type, extra] = parts;
  if (extra !== undefined || type === undefined || !isChordTypeId(type)) return null;
  if (!CHORD_KIND_TYPES.includes(type)) return null;
  return { kind, type };
}

/** Tonklassen-Liste als Antwortwert, z. B. `Eb-G-Bb`. */
export function pcList(notes: readonly NoteName[]): string {
  return notes.map(pitchClassOf).join('-');
}

/** Grundton so wählen, dass der Akkord ohne Doppelvorzeichen ins System passt. */
/** Fes, Ces, Eis und His: richtig, aber für Dreiklang-Anfänger unnötig verwirrend. */
const RARE_SPELLINGS = /^(Fb|Cb|E#|B#)\d/;

/**
 * Grundton im Bereich, so dass jeder Akkordton höchstens ein Vorzeichen trägt. Dreiklänge meiden
 * zusätzlich Fes, Ces, Eis und His (kein Des-Moll mit Fes, sondern Cis-Moll).
 */
function pickRoot(rng: Rng, type: ChordTypeId, low: number, high: number): NoteName {
  const triad = (TRIAD_TYPES as readonly ChordTypeId[]).includes(type);
  for (let attempt = 0; attempt < 80; attempt++) {
    const root = randomSpelled(rng, low, high, 1);
    const notes = chordNotes(root, type);
    if (maxAccidentals(notes) > 1) continue;
    if (triad && notes.some((n) => RARE_SPELLINGS.test(n))) continue;
    return root;
  }
  return 'C4';
}

/** Ablenker beim Bilden: andere Akkordarten auf demselben Grundton. */
function buildOptions(root: NoteName, type: ChordTypeId, rng: Rng): string[] {
  const family: readonly ChordTypeId[] = (TRIAD_TYPES as readonly ChordTypeId[]).includes(type)
    ? TRIAD_TYPES
    : (SEVENTH_TYPES as readonly ChordTypeId[]).includes(type)
      ? SEVENTH_TYPES
      : TENSION_TYPES;
  const others = rng.shuffle(family.filter((t) => t !== type)).slice(0, 3);
  const values = [type, ...others].map((t) => pcList(chordNotes(root, t)));
  return rng.shuffle([...new Set(values)]);
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null): TheoryChordQuestion {
  const parsed = parseTheoryChordItem(item);
  if (!parsed) throw new Error(`Keine Akkord-Karte: ${item}`);
  const voice = config ? pickVoice(config, rng) : 'piano';

  if (parsed.kind === 'inv') {
    const type: ChordTypeId =
      parsed.family === 'triad'
        ? rng.pick(['dur', 'moll'] as const)
        : rng.weighted(['dom7', 'm7', 'maj7'] as const, [3, 1, 1]);
    const root = pickRoot(rng, type, 53, 62);
    const notes = invert(chordNotes(root, type), parsed.inversion);
    return {
      item,
      voice,
      kind: 'inv',
      type,
      root,
      notes,
      inversion: parsed.inversion,
      family: parsed.family,
      options: [],
    };
  }

  const extended = (TENSION_TYPES as readonly ChordTypeId[]).includes(parsed.type);
  const root = extended ? pickRoot(rng, parsed.type, 57, 64) : pickRoot(rng, parsed.type, 57, 67);
  const notes = chordNotes(root, parsed.type);
  return {
    item,
    voice,
    kind: parsed.kind,
    type: parsed.type,
    root,
    notes,
    inversion: 0,
    family: null,
    options: parsed.kind === 'build' ? buildOptions(root, parsed.type, rng) : [],
  };
}

/** Wählbare Akkordarten der Lektion (für Bestimmen und Symbole). */
function lessonTypes(config: ExerciseConfig, kind: 'quality' | 'symbol'): ChordTypeId[] {
  const types: ChordTypeId[] = [];
  for (const item of config.answerItems ?? config.items) {
    const parsed = parseTheoryChordItem(item);
    if (parsed?.kind === kind && !types.includes(parsed.type)) types.push(parsed.type);
  }
  return types.sort((a, b) => CHORD_KIND_TYPES.indexOf(a) - CHORD_KIND_TYPES.indexOf(b));
}

function lessonInversions(config: ExerciseConfig, family: InversionFamily): string[] {
  const values: string[] = [];
  for (const item of config.answerItems ?? config.items) {
    const parsed = parseTheoryChordItem(item);
    if (parsed?.kind === 'inv' && parsed.family === family)
      values.push(`${family}:${String(parsed.inversion)}`);
  }
  return [...new Set(values)].sort();
}

function answerOf(q: TheoryChordQuestion): string {
  switch (q.kind) {
    case 'build':
      return pcList(q.notes);
    case 'inv':
      return `${q.family ?? 'triad'}:${String(q.inversion)}`;
    default:
      return q.type;
  }
}

function chordScore(q: TheoryChordQuestion): Score | null {
  if (q.kind === 'build') return null;
  return spelledScore(clefFor(q.notes), [[{ names: q.notes }]], { end: 'none' });
}

/** Akkord klingen lassen, mit Grundton im Bass (außer bei Umkehrungen: dann der tiefste Ton). */
function play(notes: readonly NoteName[]): Musical {
  return chordMusical(notes.map(midiOf), 2.5);
}

export const theoryChord: ExerciseLogic<TheoryChordQuestion, string> = {
  id: 'theory.chord',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => [
    ...CHORD_KIND_TYPES.flatMap((type) => [
      theoryChordItem('quality', type),
      theoryChordItem('build', type),
      theoryChordItem('symbol', type),
    ]),
    ...[0, 1, 2].map((i) => inversionItem('triad', i)),
    ...[0, 1, 2, 3].map((i) => inversionItem('seventh', i)),
  ],
  isItem: (item) => parseTheoryChordItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(14), null);
  },

  choices(config, q) {
    if (q.kind === 'build') return q.options;
    if (q.kind === 'inv') {
      const family = q.family ?? 'triad';
      const values = lessonInversions(config, family);
      return values.length >= 2
        ? values
        : (family === 'triad' ? [0, 1, 2] : [0, 1, 2, 3]).map((i) => `${family}:${String(i)}`);
    }
    const types = lessonTypes(config, q.kind);
    return types.includes(q.type) ? types : [...types, q.type];
  },

  solution: answerOf,

  evaluate(q, answer) {
    const correct = answer === answerOf(q);
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: play(q.notes),
    canArpeggiate: true,
    tempo: 80,
    autoPlay: false,
  }),

  answerPlayback(q, answer) {
    if (q.kind === 'build') {
      const pcs = answer.split('-');
      if (pcs.length < 3) return null;
      try {
        let last = midiOf(q.root) - 1;
        const midis = pcs.map((pc) => {
          let m = midiOf(withOctave(pc, 2));
          while (m <= last) m += 12;
          last = m;
          return m;
        });
        return chordMusical(midis, 2.5);
      } catch {
        return null;
      }
    }
    if (q.kind === 'quality' || q.kind === 'symbol') {
      return isChordTypeId(answer) ? play(chordNotes(q.root, answer)) : null;
    }
    return null;
  },

  notation: chordScore,

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseTheoryChordItem(a);
    const y = parseTheoryChordItem(b);
    if (!x || !y) return 0;
    if (x.kind === 'inv' || y.kind === 'inv') {
      if (x.kind !== 'inv' || y.kind !== 'inv') return 0.05;
      if (x.family !== y.family) return 0.3;
      return Math.abs(x.inversion - y.inversion) === 1 ? 0.7 : 0.5;
    }
    const p = chordType(x.type);
    const r = chordType(y.type);
    const sameKind = x.kind === y.kind ? 1 : 0.5;
    if (p.family !== r.family) return sameKind * 0.15;
    const shared = p.intervals.filter((iv) => r.intervals.includes(iv)).length;
    return sameKind * Math.min(0.85, 0.2 + (shared / Math.max(p.intervals.length, 1)) * 0.6);
  },

  rtThresholdMs: (q) => (q.kind === 'build' ? 9000 : 7000),
};

/** Für Beschriftungen: Grundton als Tonklasse. */
export function chordRootPc(q: TheoryChordQuestion): PitchClass {
  return pitchClassOf(q.root);
}
