import { toneMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { noteScore } from '@/theory/notation';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/**
 * Notenlesen (Kurs „Musiklehre“, Einheiten 6, 8 und 9):
 * - `staff:name:<Schlüssel>:<MIDI>`: Note im Notensystem benennen (C D E F G A H)
 * - `staff:octave:<Schlüssel>:<MIDI>`: genau benennen, mit Oktave (c¹, c², große Oktave …)
 * Nur Stammtöne; Schlüssel `treble` (Violin) oder `bass`.
 */
export type StaffKind = 'name' | 'octave';
export type StaffClef = 'treble' | 'bass';

const NATURAL_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

/** Lesebereiche: Benennen ohne Hilfslinien-Akrobatik, Oktaven mit Hilfslinien. */
export const STAFF_RANGES: Record<StaffKind, Record<StaffClef, { low: number; high: number }>> = {
  name: { treble: { low: 60, high: 79 }, bass: { low: 43, high: 60 } },
  octave: { treble: { low: 55, high: 84 }, bass: { low: 36, high: 64 } },
};

export function naturalsIn(low: number, high: number): number[] {
  const result: number[] = [];
  for (let m = low; m <= high; m++) if (NATURAL_PCS.has(m % 12)) result.push(m);
  return result;
}

export interface StaffQuestion extends BaseQuestion {
  kind: StaffKind;
  clef: StaffClef;
  pitch: number;
  /** Antwortmöglichkeiten bei `octave` (gleicher Buchstabe, verschiedene Oktaven). */
  options: number[];
}

export function staffItem(kind: StaffKind, clef: StaffClef, pitch: number): ItemKey {
  return `staff:${kind}:${clef}:${String(pitch)}`;
}

export function parseStaffItem(
  item: ItemKey,
): { kind: StaffKind; clef: StaffClef; pitch: number } | null {
  const [prefix, kind, clef, raw, extra] = item.split(':');
  if (prefix !== 'staff' || raw === undefined || extra !== undefined) return null;
  if (kind !== 'name' && kind !== 'octave') return null;
  if (clef !== 'treble' && clef !== 'bass') return null;
  if (!/^\d+$/.test(raw)) return null;
  const pitch = Number(raw);
  const range = STAFF_RANGES[kind][clef];
  if (pitch < range.low || pitch > range.high || !NATURAL_PCS.has(pitch % 12)) return null;
  return { kind, clef, pitch };
}

/** Diatonische Position (Stammtöne gezählt), für Ähnlichkeit nach Abstand im Notenbild. */
export function staffStep(midi: number): number {
  const index = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][midi % 12] ?? 0;
  return Math.floor(midi / 12) * 7 + index;
}

/** Vier Oktavlagen desselben Tons, zufällig verschoben, die richtige immer dabei. */
function octaveOptions(pitch: number, rng: Rng | null): number[] {
  const shift = rng ? rng.int(0, 3) : 1;
  const options: number[] = [];
  for (let k = 0; k < 4; k++) options.push(pitch + (k - shift) * 12);
  // Im Klavierumfang halten.
  const low = options[0] ?? pitch;
  const high = options[3] ?? pitch;
  const fix =
    low < 24 ? 12 * Math.ceil((24 - low) / 12) : high > 96 ? -12 * Math.ceil((high - 96) / 12) : 0;
  return options.map((m) => m + fix);
}

function build(item: ItemKey, rng: Rng | null, config: ExerciseConfig | null): StaffQuestion {
  const key = parseStaffItem(item);
  if (!key) throw new Error(`Keine Notenlese-Karte: ${item}`);
  return {
    item,
    voice: config && rng ? pickVoice(config, rng) : 'piano',
    kind: key.kind,
    clef: key.clef,
    pitch: key.pitch,
    options: key.kind === 'octave' ? octaveOptions(key.pitch, rng) : [],
  };
}

export const theoryStaff: ExerciseLogic<StaffQuestion, string> = {
  id: 'theory.staff',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () =>
    (['name', 'octave'] as const).flatMap((kind) =>
      (['treble', 'bass'] as const).flatMap((clef) => {
        const range = STAFF_RANGES[kind][clef];
        return naturalsIn(range.low, range.high).map((m) => staffItem(kind, clef, m));
      }),
    ),
  isItem: (item) => parseStaffItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(3), null);
  },

  choices: (_config, q) =>
    q.kind === 'name' ? ['0', '2', '4', '5', '7', '9', '11'] : q.options.map(String),

  solution: (q) => (q.kind === 'name' ? String(q.pitch % 12) : String(q.pitch)),

  evaluate(q, answer) {
    const correct = answer === theoryStaff.solution(q);
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: toneMusical(q.pitch, 2),
    canArpeggiate: false,
    tempo: 80,
    autoPlay: false,
  }),

  answerPlayback(q, answer) {
    if (q.kind !== 'octave') return null;
    const pitch = Number(answer);
    return Number.isFinite(pitch) && pitch >= 21 && pitch <= 108 ? toneMusical(pitch, 2) : null;
  },

  notation: (q) => noteScore(q.clef, q.pitch),

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseStaffItem(a);
    const y = parseStaffItem(b);
    if (!x || !y) return 0;
    if (x.kind !== y.kind) return 0.1;
    const base = x.clef === y.clef ? 1 : 0.5;
    const distance = Math.abs(staffStep(x.pitch) - staffStep(y.pitch));
    // Nachbarn (Linie/Zwischenraum) und Terzen werden am häufigsten verwechselt.
    return base * (distance <= 2 ? 0.8 : Math.max(0.15, 0.7 - distance * 0.06));
  },

  rtThresholdMs: (q) => (q.kind === 'name' ? 3000 : 5000),
};
