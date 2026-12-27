import { progressionMusical, toneMusical, type Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import type { KeyRef, Mode } from '@/theory/keys';
import { cadenceChords } from '../degrees/context';
import { pickItem, pickVoice, rangeFor } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey, Register } from '../types';
import { circularDistance, parseIntPart } from './shared';

/**
 * Absolutes Gehör: Tonklasse ohne Referenz erkennen. Vor jeder Frage löschen schnelle Störtöne das
 * Tonhöhengedächtnis der letzten Frage.
 *
 * Karten: `abs:<0–11>` (ein Ton, 0 = C) und `abs:<Art>:<0–11>` für die Meisterschaft (D-128):
 * - `short`: ein sehr kurzer Ton;
 * - `detuned`: ein Ton, 15–35 Cent verstimmt (gemeint ist der nächstgelegene);
 * - `dyad`: der untere Ton eines Zweiklangs;
 * - `chord`: der Grundton eines Dur- oder Molldreiklangs;
 * - `key`: der Grundton einer Kadenz in Dur oder Moll (die Tonart);
 * - `melody`: der letzte Ton einer kurzen Tonfolge.
 */
export const PITCH_CLASSES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export const ABSOLUTE_MODES = [
  'tone',
  'short',
  'detuned',
  'dyad',
  'chord',
  'key',
  'melody',
] as const;
export type AbsoluteMode = (typeof ABSOLUTE_MODES)[number];

/** Die weißen und die schwarzen Tasten, für den Einstieg in eine neue Art. */
export const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11] as const;
export const BLACK_KEYS = [1, 3, 6, 8, 10] as const;

/** Oktaven je Lage (wissenschaftliche Zählung, C4 = 60). */
export const ABSOLUTE_OCTAVES: Record<Register, readonly number[]> = {
  narrow: [4],
  normal: [3, 4, 5],
  wide: [2, 3, 4, 5, 6],
};

export function absoluteItem(pc: number, mode: AbsoluteMode = 'tone'): ItemKey {
  return mode === 'tone' ? `abs:${String(pc)}` : `abs:${mode}:${String(pc)}`;
}

export function parseAbsolute(item: ItemKey): { mode: AbsoluteMode; pc: number } | null {
  const parts = item.split(':');
  if (parts[0] !== 'abs') return null;
  const [mode, value] =
    parts.length === 2 ? ['tone', parts[1]] : parts.length === 3 ? [parts[1], parts[2]] : [];
  if (mode === undefined || (mode === 'tone' && parts.length === 3)) return null;
  if (!(ABSOLUTE_MODES as readonly string[]).includes(mode)) return null;
  const pc = parseIntPart(value);
  return pc !== null && pc >= 0 && pc <= 11 ? { mode: mode as AbsoluteMode, pc } : null;
}

/** Nur die Tonklasse (gleich welche Art). */
export function parseAbsoluteItem(item: ItemKey): number | null {
  return parseAbsolute(item)?.pc ?? null;
}

/** Ein Klang der Frage: gleichzeitige Töne (MIDI, auch mit Cent-Bruchteil) und ihre Dauer. */
export interface AbsoluteEvent {
  pitches: number[];
  beats: number;
}

export interface AbsoluteQuestion extends BaseQuestion {
  mode: AbsoluteMode;
  pc: number;
  /** Der gesuchte Ton mit Oktave (Grundton bei Akkord und Tonart, unterer bzw. letzter Ton). */
  pitch: number;
  /** Was erklingt. */
  events: AbsoluteEvent[];
  /** Dur oder Moll bei Akkord und Tonart. */
  quality?: Mode;
  /** Verstimmung in Cent (nur `detuned`). */
  cents?: number;
  /** Störtöne vor der Frage. */
  interference: number[];
}

function requireAbsolute(item: ItemKey): { mode: AbsoluteMode; pc: number } {
  const parsed = parseAbsolute(item);
  if (!parsed) throw new Error(`Keine Tonklassen-Karte: ${item}`);
  return parsed;
}

const INTERFERENCE_NOTES = 6;

function interferenceMusical(pitches: readonly number[]): Musical {
  const beats = 0.3;
  return {
    notes: pitches.map((pitch, i) => ({ beat: i * beats, beats, pitch, vel: 0.55, tag: 'noise' })),
    // Danach eine kurze Pause, bevor die Frage kommt.
    length: pitches.length * beats + 1.5,
  };
}

/** Schreibweisen für die Kadenz (nur der Klang zählt). */
const MAJOR_TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_TONICS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

/** Tonart zu Tonklasse und Tongeschlecht, wie man sie schreibt: Des-Dur, aber cis-Moll. */
export function absoluteKey(pc: number, quality: Mode): KeyRef {
  const tonics = quality === 'major' ? MAJOR_TONICS : MINOR_TONICS;
  return { tonic: tonics[pc] ?? 'C', mode: quality };
}

/** Ein Ton der Tonklasse `pc` in der Lage, möglichst innerhalb des Umfangs. */
function placePc(rng: Rng, pc: number, register: Register, low: number, high: number): number {
  const candidates = ABSOLUTE_OCTAVES[register]
    .map((oct) => 12 * (oct + 1) + pc)
    .filter((p) => p >= low && p <= high);
  return candidates.length > 0 ? rng.pick(candidates) : 60 + pc;
}

/** Lage für Klänge mit mehreren Tönen: nicht zu tief (sonst matschig), nicht zu hoch. */
function chordRegister(register: Register): Register {
  return register === 'narrow' ? 'narrow' : 'normal';
}

function build(
  item: ItemKey,
  rng: Rng,
  config: Pick<ExerciseConfig, 'register'> | null,
  voice: AbsoluteQuestion['voice'],
): AbsoluteQuestion {
  const { mode, pc } = requireAbsolute(item);
  const register = config?.register ?? 'narrow';
  const range = rangeFor(register, voice);
  // Beispiele im Lernheft: ohne Zufall und ohne Störtöne.
  const live = config !== null;

  const make = (pitch: number, events: AbsoluteEvent[], extra: Partial<AbsoluteQuestion> = {}) => {
    // Störtöne: zufällige chromatische Töne rund um die Frage, nie die gesuchte Tonklasse.
    const interference = live
      ? Array.from({ length: INTERFERENCE_NOTES }, () => {
          let p = rng.int(Math.max(36, pitch - 14), Math.min(96, pitch + 14));
          if (p % 12 === pc) p += rng.chance(0.5) ? 1 : -1;
          return p;
        })
      : [];
    return { item, voice, mode, pc, pitch, events, interference, ...extra };
  };

  switch (mode) {
    case 'tone':
    case 'short': {
      const pitch = live ? placePc(rng, pc, register, range.low, range.high) : 60 + pc;
      return make(pitch, [{ pitches: [pitch], beats: mode === 'short' ? 0.4 : 2 }]);
    }
    case 'detuned': {
      const pitch = live ? placePc(rng, pc, register, range.low, range.high) : 60 + pc;
      const size = live ? rng.int(15, 35) : 25;
      const cents = live && rng.chance(0.5) ? -size : size;
      return make(pitch, [{ pitches: [pitch + cents / 100], beats: 2 }], { cents });
    }
    case 'dyad': {
      // Unterer Ton, darüber eine kleine Terz bis große Sexte (nie die Oktave).
      const low = live
        ? placePc(rng, pc, chordRegister(register), range.low, range.high - 9)
        : 60 + pc;
      const upper = low + (live ? rng.int(3, 9) : 7);
      return make(low, [{ pitches: [low, upper], beats: 2.5 }]);
    }
    case 'chord': {
      const quality: Mode = live && rng.chance(0.5) ? 'minor' : 'major';
      const root = live
        ? placePc(rng, pc, chordRegister(register), range.low, range.high - 12)
        : 48 + pc;
      const third = root + (quality === 'major' ? 4 : 3);
      // Enge oder weite Lage, der Grundton liegt immer im Bass.
      const open = live && rng.chance(0.4);
      const pitches = open ? [root, root + 7, third + 12] : [root, third, root + 7, root + 12];
      return make(root, [{ pitches, beats: 2.5 }], { quality });
    }
    case 'key': {
      const quality: Mode = live && rng.chance(0.4) ? 'minor' : 'major';
      // Grundton zwischen F3 und E4, damit die Kadenz in der Mitte liegt.
      const tonic = 53 + ((pc - 5 + 12) % 12);
      const chords = cadenceChords(
        live ? rng : createRng(1100 + pc),
        absoluteKey(pc, quality),
        tonic,
      );
      return make(tonic, chords, { quality });
    }
    case 'melody': {
      // Drei Töne frei im Umkreis, dann der gesuchte; Schritte und kleine Sprünge.
      const last = live ? placePc(rng, pc, chordRegister(register), 55, 79) : 60 + pc;
      const before: number[] = [];
      let p = last;
      for (let i = 0; i < 3; i++) {
        let step = live ? rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) : ([2, -1, 3][i] ?? 1);
        // Kein Ton davor hat schon die gesuchte Tonklasse.
        if ((((p - step) % 12) + 12) % 12 === pc) step += step > 0 ? 1 : -1;
        p -= step;
        before.unshift(p);
      }
      const events = [...before, last].map((pitch, i) => ({
        pitches: [pitch],
        beats: i === 3 ? 2 : 0.75,
      }));
      return make(last, events);
    }
  }
}

function eventsMusical(events: readonly AbsoluteEvent[], shift = 0): Musical {
  const only = events.length === 1 ? events[0] : undefined;
  if (only?.pitches.length === 1) return toneMusical((only.pitches[0] ?? 60) + shift, only.beats);
  return progressionMusical(
    events.map((e) => ({ pitches: e.pitches.map((p) => p + shift), beats: e.beats })),
  );
}

function givenPc(answer: string): number | null {
  const pc = Number(answer);
  return answer !== '' && Number.isInteger(pc) && pc >= 0 && pc <= 11 ? pc : null;
}

export const pitchAbsolute: ExerciseLogic<AbsoluteQuestion, string> = {
  id: 'pitch.absolute',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () =>
    ABSOLUTE_MODES.flatMap((mode) => PITCH_CLASSES.map((pc) => absoluteItem(pc, mode))),
  isItem: (item) => parseAbsolute(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    return build(item, rng, config, pickVoice(config, rng));
  },

  example: (item) => build(item, createRng(1), null, 'piano'),

  choices(config, q) {
    const pcs = new Set(
      (config.answerItems ?? config.items).map(parseAbsoluteItem).filter((p) => p !== null),
    );
    pcs.add(q.pc);
    return PITCH_CLASSES.filter((pc) => pcs.has(pc)).map(String);
  },

  solution: (q) => String(q.pc),

  evaluate(q, answer) {
    const correct = answer === String(q.pc);
    const given = givenPc(answer);
    return correct || given === null
      ? { correct, score: correct ? 1 : 0 }
      : { correct, score: 0, confusion: { expected: q.item, given: absoluteItem(given, q.mode) } };
  },

  playback: (q) => {
    const playback = {
      main: eventsMusical(q.events),
      canArpeggiate: q.mode === 'dyad' || q.mode === 'chord',
      tempo: 100,
    };
    return q.interference.length > 0
      ? { ...playback, prelude: interferenceMusical(q.interference) }
      : playback;
  },

  /** „Deine Antwort“: dasselbe, aber auf der genannten Tonklasse (sauber gestimmt). */
  answerPlayback(q, answer) {
    const given = givenPc(answer);
    if (given === null) return null;
    // In derselben Oktave (bei Klängen: derselbe Abstand nach unten oder oben wie die Taste).
    const shift = given - q.pc;
    const events = q.mode === 'detuned' ? [{ pitches: [q.pitch], beats: 2 }] : q.events;
    return eventsMusical(events, shift);
  },

  similarity(a, b) {
    const x = parseAbsolute(a);
    const y = parseAbsolute(b);
    if (!x || !y) return 0;
    const near = 1 - circularDistance(x.pc, y.pc) / 7;
    return x.mode === y.mode ? near : near * 0.5;
  },

  rtThresholdMs: (q) =>
    q.mode === 'key' || q.mode === 'melody'
      ? 4500
      : q.mode === 'chord' || q.mode === 'dyad'
        ? 3500
        : 3000,
};
