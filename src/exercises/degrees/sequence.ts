import { sequenceMusical } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import { midiOf, type NoteName } from '@/theory/pitch';
import { listParam, pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey, ParamValue } from '../types';
import {
  cadenceChords,
  contextMusical,
  degreeOfPitch,
  degreePlacements,
  frameFor,
  inContext,
  keyOf,
  pickKeyContext,
  resolutionInContext,
  spellDegree,
  type KeyContext,
} from './context';
import {
  DEGREE_CONTEXTS,
  DIATONIC,
  isDegreeContext,
  isDegreeId,
  parseDegreeList,
  type DegreeContext,
  type DegreeId,
} from './items';
import { frameParam, nearestPlacement } from './single';

export const SEQUENCE_LENGTHS = [2, 3, 4, 5, 6, 7, 8] as const;
export type SequenceLength = (typeof SEQUENCE_LENGTHS)[number];

/** Tonfolge in einer Tonart, z. B. `degseq:major:3`. */
export function degreeSequenceItem(context: DegreeContext, length: SequenceLength): ItemKey {
  return `degseq:${context}:${String(length)}`;
}

export function parseDegreeSequenceItem(
  item: ItemKey,
): { context: DegreeContext; length: SequenceLength } | null {
  const [kind, context, raw, rest] = item.split(':');
  if (kind !== 'degseq' || rest !== undefined || !isDegreeContext(context)) return null;
  const length = Number(raw);
  return (SEQUENCE_LENGTHS as readonly number[]).includes(length)
    ? { context, length: length as SequenceLength }
    : null;
}

export interface DegreeSequenceQuestion extends BaseQuestion, KeyContext {
  degrees: DegreeId[];
  pitches: number[];
  notes: NoteName[];
}

/** Erlaubte Stufen aus `params.degrees`, sonst die leitereigenen der Tonart. */
export function sequencePool(config: ExerciseConfig, context: DegreeContext): DegreeId[] {
  const pool = parseDegreeList(listParam(config, 'degrees'));
  return pool.length > 0 ? pool : [...DIATONIC[context]];
}

/** Größter Sprung in Halbtönen (Parameter `leap`, Standard Quinte). */
function leapParam(config: ExerciseConfig): number {
  const value: ParamValue | undefined = config.params?.leap;
  return typeof value === 'number' && value >= 2 ? value : 7;
}

/** Umfang der Folgen: eine Quarte unter bis eine Oktave über dem Grundton, weit: zwei Oktaven. */
function sequenceSpan(config: ExerciseConfig): { low: number; high: number } {
  return config.register === 'wide' ? { low: -7, high: 19 } : { low: -5, high: 12 };
}

function requireItem(item: ItemKey): { context: DegreeContext; length: SequenceLength } {
  const parsed = parseDegreeSequenceItem(item);
  if (!parsed) throw new Error(`Keine Tonfolgen-Karte: ${item}`);
  return parsed;
}

/** Feste Lernheft-Beispiele: kurze Wendungen in C-Dur bzw. c-Moll. */
const EXAMPLES: Record<SequenceLength, readonly number[]> = {
  2: [0, 7],
  3: [4, 2, 0],
  4: [0, 4, 7, 5],
  5: [7, 5, 4, 2, 0],
  6: [0, 2, 4, 5, 7, 4],
  7: [0, 4, 7, 9, 7, 5, 4],
  8: [0, 2, 4, 5, 7, 5, 4, 2],
};

/**
 * Tonfolgen in einer Tonart: Nach Kadenz oder Drone erklingen 2–8 Töne.
 * Jeder Ton wird als Stufe benannt.
 */
export const degreeSequence: ExerciseLogic<DegreeSequenceQuestion, DegreeId[]> = {
  id: 'degree.sequence',
  answerMode: 'sequence',
  supportsHearing: false,

  allItems: () =>
    DEGREE_CONTEXTS.flatMap((ctx) => SEQUENCE_LENGTHS.map((n) => degreeSequenceItem(ctx, n))),
  isItem: (item) => parseDegreeSequenceItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { context, length } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = pickKeyContext(rng, context, frameParam(config));
    const tonicMidi = midiOf(key.tonic);
    const pool = sequencePool(config, context);
    const span = sequenceSpan(config);
    const leap = leapParam(config);

    const all = pool.flatMap((id) =>
      degreePlacements(tonicMidi, id, span).map((pitch) => ({ id, pitch })),
    );
    const first = rng.pick(all);
    const steps = [first];
    for (let i = 1; i < length; i++) {
      const prev = steps[i - 1] ?? first;
      const near = all.filter(
        (o) => o.pitch !== prev.pitch && Math.abs(o.pitch - prev.pitch) <= leap,
      );
      steps.push(near.length > 0 ? rng.pick(near) : rng.pick(all));
    }
    return {
      item,
      voice,
      ...key,
      degrees: steps.map((s) => s.id),
      pitches: steps.map((s) => s.pitch),
      notes: steps.map((s) => spellDegree(key.tonic, s.id, s.pitch)),
    };
  },

  example(item) {
    const { context, length } = requireItem(item);
    const tonic = context === 'dorian' ? 'D4' : context === 'mixolydian' ? 'G3' : 'C4';
    const tonicMidi = midiOf(tonic);
    const frame = frameFor(context, 'cadence');
    const scale = DIATONIC[context];
    // Beispiel in Dur-Halbtönen; in Moll und Modi auf die leitereigene Stufe abbilden.
    const pitches = EXAMPLES[length].map((semis) => {
      const major = degreeOfPitch(0, semis);
      const index = DIATONIC.major.indexOf(major);
      const id = scale[index] ?? major;
      return nearestPlacement(tonicMidi, id, tonicMidi + semis);
    });
    const degrees = pitches.map((p) => degreeOfPitch(tonicMidi, p));
    return {
      item,
      voice: 'piano',
      context,
      frame,
      tonic,
      cadence:
        frame === 'cadence'
          ? cadenceChords(createRng(7), keyOf({ context, tonic }), tonicMidi)
          : null,
      degrees,
      pitches,
      notes: pitches.map((p, i) => spellDegree(tonic, degrees[i] ?? '1', p)),
    };
  },

  choices(config, q) {
    return sequencePool(config, q.context);
  },

  solution: (q) => q.degrees,

  evaluate(q, answer) {
    const hits = q.degrees.filter((d, i) => answer[i] === d).length;
    const score = q.degrees.length > 0 ? hits / q.degrees.length : 0;
    return { correct: hits === q.degrees.length && answer.length === q.degrees.length, score };
  },

  playback(q) {
    const last = q.pitches[q.pitches.length - 1] ?? midiOf(q.tonic);
    return {
      main: inContext(q, sequenceMusical(q.pitches, 1)),
      reference: contextMusical(q),
      canArpeggiate: false,
      tempo: 92,
      afterAnswer: resolutionInContext(q, last),
    };
  },

  answerPlayback(q, answer) {
    if (!Array.isArray(answer) || answer.length === 0) return null;
    const tonicMidi = midiOf(q.tonic);
    const pitches: number[] = [];
    answer.forEach((id, i) => {
      if (isDegreeId(id)) pitches.push(nearestPlacement(tonicMidi, id, q.pitches[i] ?? tonicMidi));
    });
    return pitches.length > 0 ? inContext(q, sequenceMusical(pitches, 1)) : null;
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseDegreeSequenceItem(a);
    const y = parseDegreeSequenceItem(b);
    if (!x || !y) return 0;
    const base = 1 - Math.abs(x.length - y.length) / 7;
    return x.context === y.context ? base : base * 0.3;
  },

  rtThresholdMs: (q) => 2000 * Math.max(1, q.degrees.length),
};
