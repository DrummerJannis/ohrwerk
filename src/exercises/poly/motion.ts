import { progressionMusical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { retry, stepMidi, twoChords } from './shared';

/** Bewegungsarten zweier Stimmen. */
export const MOTIONS = ['parallel', 'contrary', 'oblique'] as const;
export type Motion = (typeof MOTIONS)[number];

/** Längen zweistimmiger Sätze (Anzahl Bewegungen). */
export const MOTION_LENGTHS = [2, 3, 4, 6] as const;
export type MotionLength = (typeof MOTION_LENGTHS)[number];

/** Karte „eine Bewegung“, z. B. `motion:contrary`. */
export function motionItem(motion: Motion): ItemKey {
  return `motion:${motion}`;
}

/** Karte „zweistimmiger Satz mit `length` Bewegungen“, z. B. `motionseq:3`. */
export function motionSequenceItem(length: MotionLength): ItemKey {
  return `motionseq:${String(length)}`;
}

export function parseMotionItem(item: ItemKey): Motion | null {
  const [kind, motion, rest] = item.split(':');
  if (kind !== 'motion' || rest !== undefined) return null;
  return (MOTIONS as readonly string[]).includes(motion ?? '') ? (motion as Motion) : null;
}

export function parseMotionSequenceItem(item: ItemKey): MotionLength | null {
  const [kind, raw, rest] = item.split(':');
  if (kind !== 'motionseq' || rest !== undefined) return null;
  const length = Number(raw);
  return (MOTION_LENGTHS as readonly number[]).includes(length) ? (length as MotionLength) : null;
}

export interface MotionQuestion extends BaseQuestion {
  /** Untere und obere Stimme je Zusammenklang (MIDI). */
  lower: number[];
  upper: number[];
  /** Bewegung zwischen Klang i und i + 1. */
  motions: Motion[];
}

/** Zusammenklänge in Leiterstufen: Terz, Quinte, Sexte, Oktave, Dezime. */
const CONSONANT = new Set([2, 4, 5, 7, 9]);
/** Parallel nur in Terzen, Sexten und Dezimen (Quint- und Oktavparallelen verschmelzen). */
const PARALLEL = new Set([2, 5, 9]);
/** Leitereigene Quinte h–f ist ein Tritonus: nur reine und kleine/große Konsonanzen. */
const CONSONANT_SEMITONES = new Set([3, 4, 7, 8, 9, 12, 15, 16]);
const LOWER_RANGE = { low: 43, high: 67 };
const UPPER_RANGE = { low: 57, high: 84 };

type Dyad = readonly [lower: number, upper: number];

/** Eine Bewegung in Leiterstufen; null, wenn sie von hier aus nicht passt. */
function move(rng: Rng, [l, u]: Dyad, motion: Motion): Dyad | null {
  switch (motion) {
    case 'parallel': {
      if (!PARALLEL.has(u - l)) return null;
      const d = rng.pick([-2, -1, 1, 2]);
      return [l + d, u + d];
    }
    case 'contrary': {
      const dir = rng.pick([-1, 1]);
      return [l - dir * rng.int(1, 2), u + dir * rng.int(1, 2)];
    }
    case 'oblique': {
      const d = rng.pick([-3, -2, -1, 1, 2, 3]);
      return rng.chance(0.5) ? [l, u + d] : [l + d, u];
    }
  }
}

function fits(tonic: number, [l, u]: Dyad): boolean {
  if (!CONSONANT.has(u - l)) return false;
  const low = stepMidi(tonic, l);
  const high = stepMidi(tonic, u);
  return (
    CONSONANT_SEMITONES.has(high - low) &&
    low >= LOWER_RANGE.low &&
    low <= LOWER_RANGE.high &&
    high >= UPPER_RANGE.low &&
    high <= UPPER_RANGE.high
  );
}

function startDyad(rng: Rng, first: Motion): Dyad {
  const interval = rng.pick(first === 'parallel' ? [...PARALLEL] : [...CONSONANT]);
  const l = rng.int(-2, 5);
  return [l, l + interval];
}

/** Zweistimmiger Satz mit den gewünschten (oder zufälligen) Bewegungen. */
function twoVoices(
  rng: Rng,
  tonic: number,
  motions: readonly (Motion | null)[],
): { dyads: Dyad[]; motions: Motion[] } | null {
  const chosen: Motion[] = [];
  for (const wanted of motions) {
    const prev = chosen.slice(-2);
    // Zufällige Bewegungen: nicht dreimal hintereinander dieselbe.
    const pool = MOTIONS.filter((m) => !(prev.length === 2 && prev.every((p) => p === m)));
    chosen.push(wanted ?? rng.pick(pool));
  }
  let current = startDyad(rng, chosen[0] ?? 'contrary');
  if (!fits(tonic, current)) return null;
  const dyads: Dyad[] = [current];
  for (const motion of chosen) {
    let next: Dyad | null = null;
    for (let i = 0; i < 20 && next === null; i++) {
      const candidate = move(rng, current, motion);
      if (candidate && fits(tonic, candidate)) next = candidate;
    }
    if (next === null) return null;
    dyads.push(next);
    current = next;
  }
  return { dyads, motions: chosen };
}

/** Feste Beispiele in C-Dur (Stufen über c¹). */
const EXAMPLE_SINGLE: Record<Motion, [Dyad, Dyad]> = {
  parallel: [
    [0, 2],
    [1, 3],
  ],
  contrary: [
    [0, 2],
    [-1, 4],
  ],
  oblique: [
    [0, 2],
    [0, 4],
  ],
};
const EXAMPLE_SEQUENCE: Dyad[] = [
  [0, 2],
  [-1, 4],
  [0, 5],
  [0, 4],
  [1, 3],
  [2, 4],
  [0, 4],
];
const EXAMPLE_MOTIONS: Motion[] = [
  'contrary',
  'parallel',
  'oblique',
  'contrary',
  'parallel',
  'oblique',
];

function toQuestion(
  item: ItemKey,
  voice: MotionQuestion['voice'],
  tonic: number,
  dyads: readonly Dyad[],
  motions: Motion[],
): MotionQuestion {
  return {
    item,
    voice,
    lower: dyads.map(([l]) => stepMidi(tonic, l)),
    upper: dyads.map(([, u]) => stepMidi(tonic, u)),
    motions,
  };
}

/** Bewegungsart zweier Zusammenklänge aus den Tönen: gleiche Richtung gilt als parallel. */
export function motionOfPitches(
  lower: readonly [number, number],
  upper: readonly [number, number],
): Motion {
  const dl = Math.sign(lower[1] - lower[0]);
  const du = Math.sign(upper[1] - upper[0]);
  if (dl === 0 || du === 0) return 'oblique';
  return dl === du ? 'parallel' : 'contrary';
}

/**
 * Zwei Stimmen: Bewegen sie sich parallel, gegeneinander oder bleibt eine liegen?
 * `motionseq:n` fragt einen ganzen zweistimmigen Satz Bewegung für Bewegung ab.
 */
export const polyMotion: ExerciseLogic<MotionQuestion, ItemKey | ItemKey[]> = {
  id: 'poly.motion',
  answerMode: 'choice',
  answerModeFor: (q) => (parseMotionSequenceItem(q.item) === null ? 'choice' : 'sequence'),
  supportsHearing: true,

  allItems: () => [...MOTIONS.map(motionItem), ...MOTION_LENGTHS.map(motionSequenceItem)],
  isItem: (item) => parseMotionItem(item) !== null || parseMotionSequenceItem(item) !== null,

  generate(config: ExerciseConfig, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const voice = pickVoice(config, rng);
    const single = parseMotionItem(item);
    const length = parseMotionSequenceItem(item);
    if (single === null && length === null) throw new Error(`Keine Bewegungs-Karte: ${item}`);
    const wanted: (Motion | null)[] = single
      ? [single]
      : Array.from({ length: length ?? 2 }, () => null);
    return retry(
      200,
      () => {
        const tonic = rng.int(48, 55);
        const voices = twoVoices(rng, tonic, wanted);
        return voices ? toQuestion(item, voice, tonic, voices.dyads, voices.motions) : null;
      },
      () => polyMotion.example(item),
    );
  },

  example(item) {
    const single = parseMotionItem(item);
    if (single) return toQuestion(item, 'piano', 60, EXAMPLE_SINGLE[single], [single]);
    const length = parseMotionSequenceItem(item);
    if (length === null) throw new Error(`Keine Bewegungs-Karte: ${item}`);
    return toQuestion(
      item,
      'piano',
      60,
      EXAMPLE_SEQUENCE.slice(0, length + 1),
      EXAMPLE_MOTIONS.slice(0, length),
    );
  },

  choices(config, q) {
    if (parseMotionSequenceItem(q.item) !== null) return MOTIONS.map(motionItem);
    const listed = (config.answerItems ?? config.items).filter((i) => parseMotionItem(i) !== null);
    return MOTIONS.map(motionItem).filter((i) => listed.includes(i));
  },

  solution: (q) => (parseMotionSequenceItem(q.item) === null ? q.item : q.motions.map(motionItem)),

  evaluate(q, answer) {
    if (Array.isArray(answer)) {
      const want = q.motions.map(motionItem);
      const hits = want.filter((m, i) => answer[i] === m).length;
      return {
        correct: hits === want.length && answer.length === want.length,
        score: want.length > 0 ? hits / want.length : 0,
      };
    }
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseMotionItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    const chords = q.lower.map((low, i) => [low, q.upper[i] ?? low]);
    const main =
      chords.length === 2
        ? twoChords(chords[0] ?? [], chords[1] ?? [], 2)
        : progressionMusical(
            chords.map((pitches, i) => ({ pitches, beats: i === chords.length - 1 ? 2.5 : 1.5 })),
          );
    return { main, canArpeggiate: false, tempo: 80 };
  },

  answerPlayback: () => null,

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseMotionItem(a);
    const y = parseMotionItem(b);
    if (x && y) return 0.4;
    const m = parseMotionSequenceItem(a);
    const n = parseMotionSequenceItem(b);
    if (m !== null && n !== null) return Math.max(0.1, 1 - Math.abs(m - n) / 4);
    return (x || m !== null) && (y || n !== null) ? 0.2 : 0;
  },

  rtThresholdMs: (q) => (q.motions.length > 1 ? 2500 * q.motions.length : 3500),
};
