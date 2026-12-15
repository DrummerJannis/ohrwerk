import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { clickNote, drumNote } from './sound';

/**
 * Unterteilung erkennen (Kurs „Rhythmus“): Zum Klick läuft eine gleichmäßige Kette von
 * 2 bis 7 Noten je Schlag (Achtel, Triolen, Sechzehntel, Quintolen, Sextolen, Septolen).
 * Karten `rsub:<Anzahl>`.
 */
export const SUBDIVISIONS: readonly number[] = [2, 3, 4, 5, 6, 7];

/** Tempo-Bereiche je Unterteilung: höchstens etwa acht Noten pro Sekunde. */
const TEMPO: Record<number, readonly [number, number]> = {
  2: [72, 104],
  3: [66, 96],
  4: [60, 88],
  5: [54, 80],
  6: [50, 72],
  7: [46, 66],
};

/** Ein Takt Klick vorweg, dann zwei Takte Kette. */
const LEAD_BEATS = 4;
const CHAIN_BEATS = 8;

export interface RhythmSubdivisionQuestion extends BaseQuestion {
  subdivision: number;
  tempo: number;
}

export function subdivisionItem(n: number): ItemKey {
  return `rsub:${String(n)}`;
}

export function parseSubdivisionItem(item: ItemKey): number | null {
  const [prefix, value, extra] = item.split(':');
  if (prefix !== 'rsub' || extra !== undefined || value === undefined) return null;
  const n = Number(value);
  return SUBDIVISIONS.includes(n) ? n : null;
}

function build(
  item: ItemKey,
  rng: Rng,
  voice: RhythmSubdivisionQuestion['voice'],
): RhythmSubdivisionQuestion {
  const n = parseSubdivisionItem(item);
  if (n === null) throw new Error(`Keine Unterteilungs-Karte: ${item}`);
  const [low, high] = TEMPO[n] ?? [60, 90];
  return { item, voice, subdivision: n, tempo: rng.int(low, high) };
}

/** Klick auf jedem Schlag, ab dem zweiten Takt die Kette (erste Note jeder Gruppe betont). */
export function subdivisionMusical(q: RhythmSubdivisionQuestion, n = q.subdivision): Musical {
  const notes: MusicalNote[] = [];
  const total = LEAD_BEATS + CHAIN_BEATS;
  for (let b = 0; b < total; b++) notes.push(clickNote(b, b % 4 === 0, 0.85));
  for (let b = LEAD_BEATS; b < total; b++) {
    for (let k = 0; k < n; k++) {
      notes.push(drumNote(b + k / n, 'woodblock', k === 0 ? 0.85 : 0.55, 'chain'));
    }
  }
  // Schluss auf der nächsten Eins.
  notes.push(clickNote(total, true, 0.85));
  notes.push(drumNote(total, 'woodblock', 0.85, 'chain'));
  return { notes, length: total + 1 };
}

export const rhythmSubdivision: ExerciseLogic<RhythmSubdivisionQuestion, string> = {
  id: 'rhythm.subdivision',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => SUBDIVISIONS.map(subdivisionItem),
  isItem: (item) => parseSubdivisionItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, pickVoice(config, rng));
  },

  example(item) {
    const q = build(item, createRng(1), 'piano');
    const [low, high] = TEMPO[q.subdivision] ?? [60, 90];
    return { ...q, tempo: Math.round((low + high) / 2) };
  },

  choices(config: ExerciseConfig) {
    return (config.answerItems ?? config.items)
      .map(parseSubdivisionItem)
      .filter((n): n is number => n !== null)
      .sort((a, b) => a - b)
      .filter((n, i, all) => all.indexOf(n) === i)
      .map(String);
  },

  solution: (q) => String(q.subdivision),

  evaluate(q, answer) {
    const given = Number(answer);
    const correct = given === q.subdivision;
    if (correct) return { correct, score: 1 };
    if (!SUBDIVISIONS.includes(given)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: subdivisionItem(given) } };
  },

  playback(q) {
    return { main: subdivisionMusical(q), canArpeggiate: false, tempo: q.tempo };
  },

  answerPlayback(q, answer) {
    const given = Number(answer);
    if (!SUBDIVISIONS.includes(given)) return null;
    return subdivisionMusical(q, given);
  },

  similarity(a, b) {
    const x = parseSubdivisionItem(a);
    const y = parseSubdivisionItem(b);
    if (x === null || y === null) return 0;
    const d = Math.abs(x - y);
    return d === 0 ? 1 : d === 1 ? 0.7 : d === 2 ? 0.4 : 0.2;
  },

  rtThresholdMs: () => 12_000,
};
