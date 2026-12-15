import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { drumNote, toneNote } from './sound';

/**
 * Swing oder gerade (Kurs „Rhythmus“): Ein Groove mit Becken in Achteln und einer Klavierlinie.
 * Gesucht ist das Achtelgefühl. Karten `rswing:<Gefühl>`.
 */
export type SwingFeel = 'straight' | 'light' | 'triplet' | 'hard';
export const SWING_FEELS: readonly SwingFeel[] = ['straight', 'light', 'triplet', 'hard'];

/** Anteil der ersten Achtel am Schlag: 50 % gerade, 2/3 Triolen-Swing, 3/4 punktiert. */
export const SWING_RATIOS: Record<SwingFeel, number> = {
  straight: 0.5,
  light: 0.58,
  triplet: 2 / 3,
  hard: 0.75,
};

const BARS = 4;
/** Pentatonik über dem Grundton (Halbtöne) für die Klavierlinie. */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];

export interface RhythmSwingQuestion extends BaseQuestion {
  feel: SwingFeel;
  tempo: number;
  root: number;
  /** Stufen der Klavierlinie (Index in die Pentatonik), je Achtel; -1 = Pause. */
  line: number[];
}

export function swingItem(feel: SwingFeel): ItemKey {
  return `rswing:${feel}`;
}

export function parseSwingItem(item: ItemKey): SwingFeel | null {
  const [prefix, feel, extra] = item.split(':');
  if (prefix !== 'rswing' || extra !== undefined) return null;
  return SWING_FEELS.find((f) => f === feel) ?? null;
}

function isFeel(value: string): value is SwingFeel {
  return (SWING_FEELS as readonly string[]).includes(value);
}

/** Klavierlinie: Achtel in Zweitakt-Phrasen, jede Phrase endet mit einer Pause. */
function makeLine(rng: Rng): number[] {
  const line: number[] = [];
  let step = rng.int(2, 5);
  for (let i = 0; i < BARS * 8; i++) {
    const inPhrase = i % 16;
    if (inPhrase >= 13) {
      line.push(-1);
      continue;
    }
    step = Math.max(0, Math.min(PENTATONIC.length - 1, step + rng.pick([-2, -1, -1, 1, 1, 2])));
    line.push(step);
  }
  return line;
}

function build(item: ItemKey, rng: Rng, voice: RhythmSwingQuestion['voice']): RhythmSwingQuestion {
  const feel = parseSwingItem(item);
  if (!feel) throw new Error(`Keine Swing-Karte: ${item}`);
  return {
    item,
    voice,
    feel,
    tempo: rng.int(100, 144),
    root: rng.pick([60, 62, 65, 67]),
    line: makeLine(rng),
  };
}

/** Der Groove in einem Achtelgefühl (`feel` überschreibt das der Frage, für „Deine Antwort“). */
export function swingMusical(q: RhythmSwingQuestion, feel: SwingFeel = q.feel): Musical {
  const ratio = SWING_RATIOS[feel];
  const notes: MusicalNote[] = [];
  const beats = BARS * 4;
  for (let b = 0; b < beats; b++) {
    // Becken auf jeder Achtel, Off-Beat etwas leiser; Bassdrum 1 und 3, Snare 2 und 4.
    notes.push(drumNote(b, 'hihat', 0.5));
    notes.push(drumNote(b + ratio, 'hihat', 0.38));
    notes.push(drumNote(b, b % 2 === 0 ? 'kick' : 'snare', b % 2 === 0 ? 0.6 : 0.5));
    // Walking Bass auf den Vierteln.
    const bassSteps = [0, 4, 7, 9];
    notes.push(toneNote(b, 0.8, q.root - 24 + (bassSteps[b % 4] ?? 0), 0.65, 'bass'));
  }
  q.line.forEach((step, i) => {
    if (step < 0) return;
    const beat = Math.floor(i / 2);
    const off = i % 2 === 1;
    const at = beat + (off ? ratio : 0);
    const length = off ? 1 - ratio : ratio;
    const pitch = q.root + (PENTATONIC[step] ?? 0);
    notes.push(toneNote(at, length * 0.9, pitch, off ? 0.62 : 0.72, undefined, `l${String(i)}`));
  });
  notes.push(drumNote(beats, 'kick', 0.6));
  notes.push(toneNote(beats, 1, q.root, 0.7));
  return { notes, length: beats + 1 };
}

export const rhythmSwing: ExerciseLogic<RhythmSwingQuestion, string> = {
  id: 'rhythm.swing',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => SWING_FEELS.map(swingItem),
  isItem: (item) => parseSwingItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, pickVoice(config, rng));
  },

  example(item) {
    return { ...build(item, createRng(6), 'piano'), tempo: 120 };
  },

  choices(config: ExerciseConfig) {
    const feels = (config.answerItems ?? config.items)
      .map(parseSwingItem)
      .filter((f): f is SwingFeel => f !== null);
    return SWING_FEELS.filter((f) => feels.includes(f));
  },

  solution: (q) => q.feel,

  evaluate(q, answer) {
    const correct = answer === q.feel;
    if (correct) return { correct, score: 1 };
    if (!isFeel(answer)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: swingItem(answer) } };
  },

  playback(q) {
    return { main: swingMusical(q), canArpeggiate: false, tempo: q.tempo };
  },

  answerPlayback(q, answer) {
    return isFeel(answer) ? swingMusical(q, answer) : null;
  },

  similarity(a, b) {
    const x = parseSwingItem(a);
    const y = parseSwingItem(b);
    if (!x || !y) return 0;
    const d = Math.abs(SWING_FEELS.indexOf(x) - SWING_FEELS.indexOf(y));
    return d === 0 ? 1 : d === 1 ? 0.7 : 0.3;
  },

  rtThresholdMs: () => 12_000,
};
