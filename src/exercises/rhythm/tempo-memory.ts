import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { tempoFromTaps } from '@/theory/timing';
import { joinMusical, pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey, TapAnswer, TapReview, TapTask } from '../types';
import { clickNote, drumNote, stretchNotes } from './sound';
import { TEMPO_LADDER, tempoGroove, type GrooveStyle } from './tempo';
import { beatSeconds, gradeLane, isTapAnswer, perfectTaps, tapReview } from './tapping';

/**
 * Tempo-Gedächtnis (Kurs „Rhythmus“): Ein Groove erklingt, danach tappt man sein Tempo
 * ohne Begleitung nach (acht Tipps). Karten `rtmem:<Bereich>`.
 * Lektions-Parameter: `precision` (`coarse` ±8 %, `fine` ±5 %), `distract: 'on'` spielt nach
 * dem Groove einen zweiten in anderem Tempo, den man ausblenden muss.
 */
export type MemoryZone = 'slow' | 'moderate' | 'fast';
export const MEMORY_ZONES: readonly MemoryZone[] = ['slow', 'moderate', 'fast'];

const MEMORY_RANGES: Record<MemoryZone, readonly [number, number]> = {
  slow: [60, 76],
  moderate: [80, 108],
  fast: [112, 144],
};

export const MEMORY_TOLERANCE = { coarse: 0.08, fine: 0.05 } as const;
export type MemoryPrecision = keyof typeof MEMORY_TOLERANCE;

/** So viele Tipps, dann wird ausgewertet. */
export const MEMORY_TAPS = 8;
/** Längstens so viele Sekunden Aufnahme. */
const MAX_SECONDS = 20;

export interface RhythmTempoMemoryQuestion extends BaseQuestion {
  zone: MemoryZone;
  tempo: number;
  precision: MemoryPrecision;
  style: GrooveStyle;
  root: number;
  /** Störtempo (zweiter Groove) oder null. */
  distractor: number | null;
}

export function tempoMemoryItem(zone: MemoryZone): ItemKey {
  return `rtmem:${zone}`;
}

export function parseTempoMemoryItem(item: ItemKey): MemoryZone | null {
  const [prefix, zone, extra] = item.split(':');
  if (prefix !== 'rtmem' || extra !== undefined) return null;
  return MEMORY_ZONES.find((z) => z === zone) ?? null;
}

function build(
  item: ItemKey,
  rng: Rng,
  precision: MemoryPrecision,
  distract: boolean,
  voice: RhythmTempoMemoryQuestion['voice'],
): RhythmTempoMemoryQuestion {
  const zone = parseTempoMemoryItem(item);
  if (!zone) throw new Error(`Keine Tempo-Gedächtnis-Karte: ${item}`);
  const [low, high] = MEMORY_RANGES[zone];
  const tempo = rng.pick(TEMPO_LADDER.filter((t) => t >= low && t <= high));
  // Störtempo 15–25 % daneben, nach oben oder unten.
  const factor = 1 + (rng.next() < 0.5 ? -1 : 1) * (0.15 + rng.next() * 0.1);
  return {
    item,
    voice,
    zone,
    tempo,
    precision,
    style: rng.pick(['rock', 'quarters'] as const),
    root: rng.pick([36, 38, 41, 43]),
    distractor: distract ? Math.round(tempo * factor) : null,
  };
}

/** Was vorher erklingt: der Groove, bei Störung danach ein zweiter in anderem Tempo. */
export function memoryMusical(q: RhythmTempoMemoryQuestion): Musical {
  const groove = tempoGroove(q);
  if (q.distractor === null) return groove;
  const other = tempoGroove({ tempo: q.distractor, style: 'quarters', root: q.root + 5 });
  const factor = q.tempo / q.distractor;
  const stretched: Musical = {
    notes: stretchNotes(other.notes, factor),
    length: (other.length ?? 0) * factor,
  };
  return joinMusical([groove, stretched], 2);
}

/** Die idealen Tipps: acht Schläge im Zieltempo, ab einer halben Sekunde. */
function idealTaps(q: RhythmTempoMemoryQuestion): number[] {
  const sec = beatSeconds(q.tempo);
  return Array.from({ length: MEMORY_TAPS }, (_, k) => 0.5 + k * sec);
}

/** Getapptes Tempo in BPM (Ausgleichsgerade, mindestens vier Tipps). */
export function tappedTempo(answer: TapAnswer): number | null {
  return tempoFromTaps(answer.taps);
}

export function memoryTask(): TapTask {
  // Keine Begleitung: Das Abspieltempo 60 macht Schläge zu Sekunden.
  return {
    backing: { notes: [], length: MAX_SECONDS },
    tempo: 60,
    from: 0,
    until: MAX_SECONDS,
    hands: 1,
    countIn: 0,
    maxTaps: MEMORY_TAPS,
  };
}

/** Grafik: Raster im Zieltempo ab dem ersten Tipp, so wird Abdriften sichtbar. */
export function memoryReview(q: RhythmTempoMemoryQuestion, answer: TapAnswer): TapReview {
  const sec = beatSeconds(q.tempo);
  const first = answer.taps[0] ?? 0.5;
  const targets = Array.from({ length: MEMORY_TAPS }, (_, k) => first + k * sec);
  const tolerance = Math.min(0.1, sec * MEMORY_TOLERANCE[q.precision]);
  const grade = gradeLane(targets, answer.taps, tolerance);
  const review = tapReview(
    {
      tempo: q.tempo,
      from: first / sec - 0.5,
      until: (targets.at(-1) ?? first) / sec + 0.5,
      beatStep: 1,
      barLength: 4,
    },
    [grade],
    tolerance,
  );
  // Raster ab dem ersten Tipp statt ab Schlag 0: genau die Ziele.
  review.beats = [...targets];
  review.bars = [first];
  review.tempo = { target: q.tempo, tapped: tappedTempo(answer) };
  return review;
}

export interface MemoryResult {
  tapped: number | null;
  /** Abweichung in Prozent (positiv = zu schnell). */
  percent: number | null;
  correct: boolean;
  score: number;
}

export function memoryResult(q: RhythmTempoMemoryQuestion, answer: TapAnswer): MemoryResult {
  const tapped = tappedTempo(answer);
  if (tapped === null || answer.taps.length < MEMORY_TAPS - 2) {
    return { tapped, percent: null, correct: false, score: 0 };
  }
  const off = (tapped - q.tempo) / q.tempo;
  const tolerance = MEMORY_TOLERANCE[q.precision];
  const correct = Math.abs(off) <= tolerance;
  return {
    tapped,
    percent: off * 100,
    correct,
    // Daneben: Teilpunkte für die Statistik, nach Abstand.
    score: correct ? 1 : Math.max(0, Math.min(0.9, 1 - Math.abs(off) / (tolerance * 3))),
  };
}

export const rhythmTempoMemory: ExerciseLogic<RhythmTempoMemoryQuestion, TapAnswer> = {
  id: 'rhythm.tempoMemory',
  answerMode: 'tap',
  supportsHearing: false,

  allItems: () => MEMORY_ZONES.map(tempoMemoryItem),
  isItem: (item) => parseTempoMemoryItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const precision = stringParam(config, 'precision', 'coarse') === 'fine' ? 'fine' : 'coarse';
    const distract = stringParam(config, 'distract', 'off') === 'on';
    return build(item, rng, precision, distract, pickVoice(config, rng));
  },

  example(item) {
    return build(item, createRng(4), 'coarse', false, 'piano');
  },

  choices: () => [],

  solution: (q) => perfectTaps(idealTaps(q)),

  evaluate(q, answer) {
    if (!isTapAnswer(answer)) return { correct: false, score: 0 };
    const result = memoryResult(q, answer);
    return { correct: result.correct, score: result.score };
  },

  playback(q) {
    return { main: memoryMusical(q), canArpeggiate: false, tempo: q.tempo };
  },

  answerPlayback(q, answer) {
    if (!isTapAnswer(answer) || answer.taps.length === 0) return null;
    // Deine Tipps (Holzblock), dazu leise der Klick im Zieltempo ab deinem ersten Tipp.
    const sec = beatSeconds(q.tempo);
    const first = answer.taps[0] ?? 0;
    const notes: MusicalNote[] = answer.taps.map((t) =>
      drumNote((t - first) / sec, 'woodblock', 0.85, 'tap'),
    );
    for (let k = 0; k < MEMORY_TAPS; k++) notes.push(clickNote(k, k === 0, 0.6));
    const last = Math.max(...notes.map((n) => n.beat));
    return { notes, length: last + 1 };
  },

  tapTask: () => memoryTask(),

  tapReview(q, answer) {
    if (!isTapAnswer(answer) || answer.taps.length === 0) return null;
    return memoryReview(q, answer);
  },

  similarity(a, b) {
    const x = parseTempoMemoryItem(a);
    const y = parseTempoMemoryItem(b);
    if (!x || !y) return 0;
    return x === y ? 1 : 0.4;
  },

  rtThresholdMs: () => 60_000,
};
