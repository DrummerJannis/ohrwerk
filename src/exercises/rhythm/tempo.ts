import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { rockGroove, stretchNotes, toneNote } from './sound';

/**
 * Tempo schätzen (Kurs „Rhythmus“): Ein Groove erklingt, gesucht ist das Tempo in BPM.
 * Karten `rtempo:<Bereich>`; Genauigkeit über den Lektions-Parameter `precision`:
 * `coarse` = Auswahl in Schritten von etwa 20 % (also ±10 %), `fine` = etwa 10 % (±5 %),
 * `exact` = benachbarte Metronomzahlen, etwa 4 % (±2 %).
 */
export type TempoZone = 'slow' | 'moderate' | 'fast' | 'veryFast';
export const TEMPO_ZONES: readonly TempoZone[] = ['slow', 'moderate', 'fast', 'veryFast'];

/** Bereiche in BPM (Viertel), inklusive. */
export const ZONE_RANGES: Record<TempoZone, readonly [number, number]> = {
  slow: [60, 76],
  moderate: [80, 108],
  fast: [112, 144],
  veryFast: [152, 192],
};

/** Metronomzahlen nach Mälzel: jeder Schritt etwa 4–5 % schneller. */
export const TEMPO_LADDER: readonly number[] = [
  48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120,
  126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208, 216, 224, 232, 240,
];

export type TempoPrecision = 'coarse' | 'fine' | 'exact';
const PRECISIONS: readonly TempoPrecision[] = ['coarse', 'fine', 'exact'];

/** Abstand der Antwortmöglichkeiten in Leitersprossen. */
const STEP: Record<TempoPrecision, number> = { coarse: 4, fine: 2, exact: 1 };
const CHOICES = 5;

export type GrooveStyle = 'rock' | 'quarters' | 'sixteenths';

export interface RhythmTempoQuestion extends BaseQuestion {
  zone: TempoZone;
  tempo: number;
  precision: TempoPrecision;
  /** Auswahl in BPM, aufsteigend, enthält `tempo`. */
  options: number[];
  style: GrooveStyle;
  /** Grundton des Basses. */
  root: number;
}

export function tempoItem(zone: TempoZone): ItemKey {
  return `rtempo:${zone}`;
}

export function parseTempoItem(item: ItemKey): TempoZone | null {
  const [prefix, zone, extra] = item.split(':');
  if (prefix !== 'rtempo' || extra !== undefined) return null;
  return TEMPO_ZONES.find((z) => z === zone) ?? null;
}

/** Italienische Tempobezeichnung (grobe Zuordnung, wie auf dem Metronom). */
export function tempoTerm(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 66) return 'Larghetto';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 156) return 'Allegro';
  if (bpm < 176) return 'Vivace';
  return 'Presto';
}

/** Auswahl: fünf Werte im gleichen Leiterabstand, das Ziel an zufälliger Stelle. */
export function tempoOptions(tempo: number, precision: TempoPrecision, rng: Rng): number[] {
  const index = TEMPO_LADDER.indexOf(tempo);
  if (index < 0) throw new Error(`Kein Leitertempo: ${String(tempo)}`);
  const step = STEP[precision];
  const positions: number[] = [];
  for (let at = 0; at < CHOICES; at++) {
    const first = index - at * step;
    const last = first + (CHOICES - 1) * step;
    if (first >= 0 && last < TEMPO_LADDER.length) positions.push(first);
  }
  const first = rng.pick(positions);
  return Array.from({ length: CHOICES }, (_, i) => TEMPO_LADDER[first + i * step] ?? tempo);
}

function build(
  item: ItemKey,
  rng: Rng,
  precision: TempoPrecision,
  voice: RhythmTempoQuestion['voice'],
): RhythmTempoQuestion {
  const zone = parseTempoItem(item);
  if (!zone) throw new Error(`Keine Tempo-Karte: ${item}`);
  const [low, high] = ZONE_RANGES[zone];
  const tempo = rng.pick(TEMPO_LADDER.filter((t) => t >= low && t <= high));
  const style: GrooveStyle =
    tempo <= 100
      ? rng.pick(['rock', 'sixteenths', 'quarters'] as const)
      : rng.pick(['rock', 'quarters'] as const);
  return {
    item,
    voice,
    zone,
    tempo,
    precision,
    options: tempoOptions(tempo, precision, rng),
    style,
    root: rng.pick([36, 38, 41, 43, 45]),
  };
}

/** Takte je Groove: langsam zwei, schneller vier (mindestens etwa fünf Sekunden). */
export function grooveBars(tempo: number): number {
  return tempo < 100 ? 2 : 4;
}

/** Groove mit Bass im Tempo der Frage (in Schlägen; das Abspieltempo ist `q.tempo`). */
export function tempoGroove(q: Pick<RhythmTempoQuestion, 'tempo' | 'style' | 'root'>): Musical {
  const beats = grooveBars(q.tempo) * 4;
  const hats = q.style === 'quarters' ? 4 : q.style === 'sixteenths' ? 16 : 8;
  const notes: MusicalNote[] = rockGroove(beats, { hats });
  const steps = [0, 0, 5, 7];
  for (let b = 0; b < beats; b += 2) {
    const root = q.root + (steps[Math.floor(b / 4) % steps.length] ?? 0);
    notes.push(toneNote(b, 1.6, root, 0.7, 'bass'));
  }
  return { notes, length: beats };
}

export const rhythmTempo: ExerciseLogic<RhythmTempoQuestion, string> = {
  id: 'rhythm.tempo',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => TEMPO_ZONES.map(tempoItem),
  isItem: (item) => parseTempoItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const wanted = stringParam(config, 'precision', 'coarse');
    const precision = PRECISIONS.find((p) => p === wanted) ?? 'coarse';
    return build(item, rng, precision, pickVoice(config, rng));
  },

  example(item) {
    return build(item, createRng(2), 'coarse', 'piano');
  },

  choices(_config: ExerciseConfig, q) {
    return q.options.map(String);
  },

  solution: (q) => String(q.tempo),

  evaluate(q, answer) {
    const given = Number(answer);
    const correct = given === q.tempo;
    if (correct) return { correct, score: 1 };
    if (!Number.isFinite(given) || given <= 0) return { correct, score: 0 };
    // Teilpunkte nach Abstand in Prozent: Knapp daneben zählt teilweise zum Ergebnis.
    const off = Math.abs(given - q.tempo) / q.tempo;
    return { correct, score: Math.max(0, 1 - off * 4) };
  },

  playback(q) {
    return { main: tempoGroove(q), canArpeggiate: false, tempo: q.tempo };
  },

  answerPlayback(q, answer) {
    const given = Number(answer);
    if (!Number.isFinite(given) || given <= 0) return null;
    // Derselbe Groove im gewählten Tempo, abgespielt im Tempo der Frage.
    const groove = tempoGroove({ ...q, tempo: given });
    const factor = q.tempo / given;
    return { notes: stretchNotes(groove.notes, factor), length: (groove.length ?? 0) * factor };
  },

  similarity(a, b) {
    const x = parseTempoItem(a);
    const y = parseTempoItem(b);
    if (!x || !y) return 0;
    const distance = Math.abs(TEMPO_ZONES.indexOf(x) - TEMPO_ZONES.indexOf(y));
    return distance === 0 ? 1 : distance === 1 ? 0.5 : 0.2;
  },

  rtThresholdMs: () => 12_000,
};
