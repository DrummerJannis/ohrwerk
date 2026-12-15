import { progressionMusical, type Musical } from '@/audio/plan';
import { generateMelody, type MelodyMeter } from '@/generators/melody';
import { createRng, type Rng } from '@/generators/rng';
import { chordPitchClasses, type ChordTypeId } from '@/theory/chords';
import { functionLabel, romanNumeral, type ChordRef } from '@/theory/harmony';
import { degreePitchClass, keySignature, keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { melodyBars, melodyScore, type Melody } from '@/theory/melody';
import { spelledScore, type Score } from '@/theory/notation';
import { midiOf, transpose, withOctave, type NoteName, type PitchClass } from '@/theory/pitch';
import { melodyMusical } from '../melody/dictation';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/**
 * Stufen und Funktionen (Kurs „Musiklehre“, Einheiten 15, 19 und 22):
 * - `tfunc:degree:<major|minor>:<1–7>`: Stufe eines Akkords in der Tonart (I, ii, V …)
 * - `tfunc:function:<major|minor>:<1–7>`: Funktion (T, S, D, Tp, Sp, Dp, t, s, tP, sP, Đ⁷)
 * - `tfunc:cadence:<ganz|halb|plagal|trug>`: Schlussform am Ende einer kurzen Folge
 * - `tfunc:ext:<D7|DD|ZD|sN|Dv>`: Funktion des mittleren Akkords (erweiterte Funktionstheorie)
 * - `tfunc:form:<period|sentence>`: Form einer achttaktigen Melodie (Periode: Takt 5–6
 *   wiederholen Takt 1–2; Satz: Takt 3–4 wiederholen Takt 1–2)
 */
export type TheoryFunctionKind = 'degree' | 'function' | 'cadence' | 'ext' | 'form';
export const CADENCE_TYPES = ['ganz', 'halb', 'plagal', 'trug'] as const;
export type CadenceType = (typeof CADENCE_TYPES)[number];
export const EXT_CODES = ['D7', 'DD', 'ZD', 'sN', 'Dv'] as const;
export type ExtCode = (typeof EXT_CODES)[number];
export const FORM_TYPES = ['period', 'sentence'] as const;
export type FormType = (typeof FORM_TYPES)[number];

/** Stufen, die je Tongeschlecht abgefragt werden (in Moll mit Leitton: V Dur, vii° auf ♯7). */
export const FUNCTION_DEGREES: Record<Mode, readonly number[]> = {
  major: [1, 2, 3, 4, 5, 6, 7],
  minor: [1, 3, 4, 5, 6, 7],
};

export interface FunctionChord {
  ref: ChordRef;
  /** Gesetzte Oberstimmen (enge Lage), von unten nach oben. */
  notes: NoteName[];
  /** Basston (nur zum Hören). */
  bass: NoteName;
}

export interface TheoryFunctionQuestion extends BaseQuestion {
  kind: TheoryFunctionKind;
  key: KeyRef;
  /** Gefragte Stufe (`degree`, `function`), sonst 0. */
  degree: number;
  /** Schlussform, erweiterte Funktion oder Form. */
  code: string;
  chords: FunctionChord[];
  /** Nur bei Formfragen: die achttaktige Melodie. */
  melody?: Melody;
}

export function theoryFunctionItem(kind: TheoryFunctionKind, code: string): ItemKey {
  return `tfunc:${kind}:${code}`;
}

export type ParsedFunctionItem =
  | { kind: 'degree'; mode: Mode; degree: number }
  | { kind: 'function'; mode: Mode; degree: number }
  | { kind: 'cadence'; code: CadenceType }
  | { kind: 'ext'; code: ExtCode }
  | { kind: 'form'; code: FormType };

export function parseTheoryFunctionItem(item: ItemKey): ParsedFunctionItem | null {
  const parts = item.split(':');
  if (parts[0] !== 'tfunc') return null;
  const kind = parts[1];
  if (kind === 'degree' || kind === 'function') {
    const [, , mode, raw, extra] = parts;
    if (extra !== undefined || (mode !== 'major' && mode !== 'minor')) return null;
    const degree = Number(raw);
    if (!/^[1-7]$/.test(raw ?? '') || !FUNCTION_DEGREES[mode].includes(degree)) return null;
    return kind === 'degree' ? { kind, mode, degree } : { kind, mode, degree };
  }
  const [, , code, extra] = parts;
  if (extra !== undefined || code === undefined) return null;
  if (kind === 'cadence' && (CADENCE_TYPES as readonly string[]).includes(code))
    return { kind, code: code as CadenceType };
  if (kind === 'ext' && (EXT_CODES as readonly string[]).includes(code))
    return { kind, code: code as ExtCode };
  if (kind === 'form' && (FORM_TYPES as readonly string[]).includes(code))
    return { kind, code: code as FormType };
  return null;
}

const MAJOR_TRIADS: readonly ChordTypeId[] = ['dur', 'moll', 'moll', 'dur', 'dur', 'moll', 'verm'];
const MINOR_TRIADS: readonly ChordTypeId[] = ['moll', 'verm', 'dur', 'moll', 'dur', 'dur', 'verm'];

/** Leitereigener Akkord einer Stufe; in Moll mit Leitton (V Dur, vii° auf der erhöhten 7). */
export function degreeChord(key: KeyRef, degree: number, seventh = false): ChordRef {
  const raised = key.mode === 'minor' && degree === 7 ? 1 : 0;
  const root = degreePitchClass(key, degree, raised);
  const triad = (key.mode === 'major' ? MAJOR_TRIADS : MINOR_TRIADS)[degree - 1] ?? 'dur';
  if (!seventh) return { root, type: triad };
  if (degree === 5) return { root, type: 'dom7' };
  if (degree === 7) return { root, type: key.mode === 'major' ? 'm7b5' : 'dim7' };
  return { root, type: triad === 'dur' ? (degree === 1 || degree === 4 ? 'maj7' : 'dom7') : 'm7' };
}

/** Beschriftung einer Stufe nach Stufen- oder Funktionstheorie. */
export function degreeLabel(key: KeyRef, degree: number, system: 'degree' | 'function'): string {
  const chord = degreeChord(key, degree);
  return system === 'degree'
    ? romanNumeral(key, chord)
    : (functionLabel(key, chord) ?? romanNumeral(key, chord));
}

/**
 * Enge Lage mit kurzen Wegen: Von allen Lagen im Bereich nimmt jeder Akkord die, die dem
 * vorigen am nächsten liegt. Der erste Akkord steht in Grundstellung um e¹–c².
 */
export function voiceChords(refs: readonly ChordRef[]): FunctionChord[] {
  const result: FunctionChord[] = [];
  let previous: number[] | null = null;
  for (const ref of refs) {
    const pcs = chordPitchClasses(ref.root, ref.type);
    const candidates: { notes: NoteName[]; midis: number[]; rotation: number }[] = [];
    for (let rotation = 0; rotation < pcs.length; rotation++) {
      const order = [...pcs.slice(rotation), ...pcs.slice(0, rotation)];
      for (const oct of [3, 4, 5]) {
        const notes: NoteName[] = [withOctave(order[0] ?? 'C', oct)];
        for (const pc of order.slice(1)) {
          const below = midiOf(notes[notes.length - 1] ?? 'C4');
          let next = withOctave(pc, oct);
          while (midiOf(next) <= below) next = transpose(next, '8P');
          notes.push(next);
        }
        const midis = notes.map(midiOf);
        if ((midis[0] ?? 0) >= 57 && (midis[midis.length - 1] ?? 0) <= 81)
          candidates.push({ notes, midis, rotation });
      }
    }
    const mean = (values: readonly number[]) =>
      values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
    const cost = (c: { midis: number[]; rotation: number }): number => {
      // Erster Akkord: Grundstellung um e¹; danach möglichst wenig Bewegung.
      if (!previous) return Math.abs((c.midis[0] ?? 0) - 62) + (c.rotation === 0 ? 0 : 24);
      return (
        Math.abs(mean(c.midis) - mean(previous)) +
        Math.abs((c.midis[0] ?? 0) - (previous[0] ?? 0)) * 0.5
      );
    };
    const best = [...candidates].sort((a, b) => cost(a) - cost(b))[0];
    if (!best) throw new Error(`Keine Lage für ${ref.root}${ref.type}`);
    previous = best.midis;
    let bass = withOctave(ref.root, 2);
    while (midiOf(bass) < 40) bass = transpose(bass, '8P');
    while (midiOf(bass) > 52) bass = transpose(bass, '-8P');
    result.push({ ref, notes: best.notes, bass });
  }
  return result;
}

const CADENCE_DEGREES: Record<CadenceType, readonly (readonly number[])[]> = {
  ganz: [
    [1, 4, 5, 1],
    [1, 2, 5, 1],
    [6, 4, 5, 1],
  ],
  halb: [
    [1, 4, 1, 5],
    [1, 6, 4, 5],
    [1, 2, 5],
  ],
  plagal: [
    [1, 5, 4, 1],
    [1, 6, 4, 1],
  ],
  trug: [
    [1, 4, 5, 6],
    [1, 2, 5, 6],
  ],
};

/** Die Akkorde der erweiterten Funktionen, Zielakkord in der Mitte. */
function extChords(code: ExtCode, key: KeyRef, rng: Rng): ChordRef[] {
  const tonic = degreeChord(key, 1);
  switch (code) {
    case 'D7':
      return [tonic, degreeChord(key, 5, true), tonic];
    case 'DD':
      // Dominante der Dominante: Dur-Septakkord auf der 2. Stufe.
      return [tonic, { root: degreePitchClass(key, 2), type: 'dom7' }, degreeChord(key, 5)];
    case 'ZD': {
      const target = rng.pick(key.mode === 'major' ? [2, 3, 4, 6] : [4, 6]);
      const targetChord = degreeChord(key, target);
      const root = transposePc(targetChord.root, '5P');
      return [tonic, { root, type: 'dom7' }, targetChord];
    }
    case 'sN':
      return [tonic, { root: degreePitchClass(key, 2, -1), type: 'dur' }, degreeChord(key, 5)];
    case 'Dv':
      return [
        degreeChord(key, rng.pick([4, 1])),
        { root: degreePitchClass(key, 7, key.mode === 'minor' ? 1 : 0), type: 'verm' },
        tonic,
      ];
  }
}

function transposePc(pc: PitchClass, interval: string): PitchClass {
  return transpose(withOctave(pc, 4), interval).replace(/-?\d+$/, '');
}

function pickKey(rng: Rng, mode: Mode): KeyRef {
  return rng.pick(keysUpTo(3, mode));
}

/**
 * Welche Formen eine achttaktige Melodie erfüllt: Periode, wenn Takt 5–6 die Takte 1–2
 * wiederholen, Satz, wenn Takt 3–4 sie wiederholen.
 */
export function formsOf(melody: Melody): FormType[] {
  const bars = melodyBars(melody).map((bar) =>
    JSON.stringify(bar.map((e) => [e.pitch, e.value, e.dots, e.at])),
  );
  const repeats = (from: number) => bars[0] === bars[from] && bars[1] === bars[from + 1];
  return FORM_TYPES.filter((form) => repeats(form === 'period' ? 4 : 2));
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null): TheoryFunctionQuestion {
  const parsed = parseTheoryFunctionItem(item);
  if (!parsed) throw new Error(`Keine Funktions-Karte: ${item}`);
  const voice = config ? pickVoice(config, rng) : 'piano';
  if (parsed.kind === 'degree' || parsed.kind === 'function') {
    const key = pickKey(rng, parsed.mode);
    const chords = voiceChords([degreeChord(key, parsed.degree)]);
    return { item, voice, kind: parsed.kind, key, degree: parsed.degree, code: '', chords };
  }
  if (parsed.kind === 'form') {
    const key = pickKey(rng, rng.chance(0.75) ? 'major' : 'minor');
    const meters: readonly MelodyMeter[] = ['4/4', '3/4'];
    const meter = rng.pick(meters);
    const make = () =>
      generateMelody(rng, {
        key,
        meter,
        bars: 8,
        rhythm: 'basic',
        range: 'octave',
        maxLeap: 4,
        stepShare: 0.75,
        form: parsed.code,
      }).melody;
    // Die jeweils andere Form darf nicht zufällig auch passen (sonst wäre die Frage zweideutig).
    let melody = make();
    for (let tries = 0; tries < 8 && formsOf(melody).length !== 1; tries++) melody = make();
    return { item, voice, kind: 'form', key, degree: 0, code: parsed.code, chords: [], melody };
  }
  if (parsed.kind === 'cadence') {
    const key = pickKey(rng, rng.chance(0.7) ? 'major' : 'minor');
    const degrees = rng.pick(CADENCE_DEGREES[parsed.code]);
    const chords = voiceChords(degrees.map((d) => degreeChord(key, d)));
    return { item, voice, kind: 'cadence', key, degree: 0, code: parsed.code, chords };
  }
  // Neapolitaner klassisch in Moll, die anderen überwiegend in Dur.
  const mode: Mode = parsed.code === 'sN' ? 'minor' : rng.chance(0.8) ? 'major' : 'minor';
  const key = pickKey(rng, mode);
  const chords = voiceChords(extChords(parsed.code, key, rng));
  return { item, voice, kind: 'ext', key, degree: 0, code: parsed.code, chords };
}

function lessonValues(config: ExerciseConfig, q: TheoryFunctionQuestion): string[] {
  const values: string[] = [];
  for (const item of config.answerItems ?? config.items) {
    const p = parseTheoryFunctionItem(item);
    if (p?.kind !== q.kind) continue;
    if (p.kind === 'degree' || p.kind === 'function') {
      if (p.mode === q.key.mode) values.push(String(p.degree));
    } else values.push(p.code);
  }
  const order: readonly string[] =
    q.kind === 'cadence'
      ? CADENCE_TYPES
      : q.kind === 'ext'
        ? EXT_CODES
        : q.kind === 'form'
          ? FORM_TYPES
          : ['1', '2', '3', '4', '5', '6', '7'];
  return [...new Set(values)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function answerOf(q: TheoryFunctionQuestion): string {
  return q.kind === 'degree' || q.kind === 'function' ? String(q.degree) : q.code;
}

function functionScore(q: TheoryFunctionQuestion): Score {
  if (q.melody) {
    return melodyScore(q.melody, { clef: 'treble', signature: keySignature(q.key), end: 'final' });
  }
  return spelledScore('treble', [q.chords.map((c) => ({ names: c.notes }))], {
    signature: keySignature(q.key),
    end: q.kind === 'cadence' ? 'final' : 'none',
  });
}

function chordsMusical(chords: readonly FunctionChord[], beats = 1.5): Musical {
  return progressionMusical(
    chords.map((c) => ({ pitches: [midiOf(c.bass), ...c.notes.map(midiOf)], beats })),
  );
}

export const theoryFunction: ExerciseLogic<TheoryFunctionQuestion, string> = {
  id: 'theory.function',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => [
    ...(['degree', 'function'] as const).flatMap((kind) =>
      (['major', 'minor'] as const).flatMap((mode) =>
        FUNCTION_DEGREES[mode].map((d) => theoryFunctionItem(kind, `${mode}:${String(d)}`)),
      ),
    ),
    ...CADENCE_TYPES.map((c) => theoryFunctionItem('cadence', c)),
    ...EXT_CODES.map((c) => theoryFunctionItem('ext', c)),
    ...FORM_TYPES.map((c) => theoryFunctionItem('form', c)),
  ],
  isItem: (item) => parseTheoryFunctionItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(15), null);
  },

  choices(config, q) {
    const values = lessonValues(config, q);
    const answer = answerOf(q);
    return values.includes(answer) ? values : [...values, answer];
  },

  solution: answerOf,

  evaluate(q, answer) {
    const correct = answer === answerOf(q);
    return { correct, score: correct ? 1 : 0 };
  },

  playback(q) {
    if (q.melody) {
      return { main: melodyMusical(q.melody), canArpeggiate: false, tempo: 104, autoPlay: false };
    }
    // Einzelner Akkord: erst die Tonika als Bezug, dann der gefragte Akkord.
    const chords =
      q.kind === 'degree' || q.kind === 'function'
        ? [...voiceChords([degreeChord(q.key, 1)]), ...q.chords]
        : q.chords;
    return { main: chordsMusical(chords), canArpeggiate: false, tempo: 72, autoPlay: false };
  },

  answerPlayback(q, answer) {
    if (q.kind !== 'degree' && q.kind !== 'function') return null;
    const degree = Number(answer);
    if (!FUNCTION_DEGREES[q.key.mode].includes(degree)) return null;
    return chordsMusical(voiceChords([degreeChord(q.key, 1), degreeChord(q.key, degree)]));
  },

  notation: functionScore,

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseTheoryFunctionItem(a);
    const y = parseTheoryFunctionItem(b);
    if (!x || !y) return 0;
    if (x.kind !== y.kind) return 0.1;
    if (
      (x.kind === 'degree' || x.kind === 'function') &&
      (y.kind === 'degree' || y.kind === 'function')
    ) {
      if (x.mode !== y.mode) return 0.3;
      // Terzverwandte (Parallelen) und Quintnachbarn werden am häufigsten verwechselt.
      const d = Math.abs(x.degree - y.degree);
      return d === 2 || d === 5 ? 0.75 : d === 3 || d === 4 ? 0.6 : 0.4;
    }
    if (x.kind === 'cadence' && y.kind === 'cadence') {
      const pair = [x.code, y.code].sort().join('-');
      return pair === 'ganz-trug' || pair === 'ganz-plagal' ? 0.8 : 0.5;
    }
    if (x.kind === 'form' && y.kind === 'form') return 0.8;
    return 0.5;
  },

  rtThresholdMs: (q) =>
    q.kind === 'form' ? 20000 : q.kind === 'cadence' || q.kind === 'ext' ? 10000 : 7000,
};

export type { ChordRef };
