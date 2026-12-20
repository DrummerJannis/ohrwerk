import { sequenceMusical, toneMusical } from '@/audio/plan';
import { rangeCenter } from '@/generators/register';
import { intervalBySemitones, isIntervalId, type IntervalId } from '@/theory/intervals';
import { midiToNote, type NoteName } from '@/theory/pitch';
import { listParam, pickItem, pickVoice, rangeFor, stringParam } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { semitones, sortBySize, STEP_IDS } from './items';

export const CHAIN_LENGTHS = [3, 4, 5, 6, 7, 8] as const;
export type ChainLength = (typeof CHAIN_LENGTHS)[number];

export function chainItem(length: ChainLength): ItemKey {
  return `chain:${String(length)}`;
}

export function parseChainItem(item: ItemKey): ChainLength | null {
  const [kind, raw] = item.split(':');
  if (kind !== 'chain' || raw === undefined) return null;
  const n = Number(raw);
  return (CHAIN_LENGTHS as readonly number[]).includes(n) ? (n as ChainLength) : null;
}

export interface ChainStep {
  interval: IntervalId;
  direction: 'up' | 'down';
}

export interface ChainQuestion extends BaseQuestion {
  notes: number[];
  names: NoteName[];
  steps: ChainStep[];
}

/** Erlaubte Schritte aus `params.intervals` (Standard: kleine Sekunde bis Oktave). */
export function chainIntervals(config: ExerciseConfig): IntervalId[] {
  const raw = listParam(config, 'intervals');
  const ids = (raw ?? STEP_IDS).filter(
    (id): id is IntervalId => isIntervalId(id) && STEP_IDS.includes(id),
  );
  return sortBySize(ids.length > 0 ? ids : STEP_IDS);
}

function requireLength(item: ItemKey): ChainLength {
  const n = parseChainItem(item);
  if (n === null) throw new Error(`Keine Ketten-Karte: ${item}`);
  return n;
}

function stepsOf(notes: readonly number[]): ChainStep[] {
  const steps: ChainStep[] = [];
  for (let i = 1; i < notes.length; i++) {
    const diff = (notes[i] ?? 0) - (notes[i - 1] ?? 0);
    steps.push({
      interval: intervalBySemitones(Math.abs(diff)).id,
      direction: diff >= 0 ? 'up' : 'down',
    });
  }
  return steps;
}

const EXAMPLES: Record<ChainLength, readonly number[]> = {
  3: [60, 64, 67],
  4: [60, 67, 64, 65],
  5: [60, 67, 64, 65, 62],
  6: [60, 67, 64, 69, 65, 67],
  7: [60, 67, 64, 69, 65, 62, 67],
  8: [60, 64, 67, 72, 69, 65, 62, 60],
};

/** Intervallketten: jeden Schritt einer kurzen Tonfolge benennen. */
export const intervalChain: ExerciseLogic<ChainQuestion, IntervalId[]> = {
  id: 'interval.chain',
  answerMode: 'sequence',
  supportsHearing: false,

  allItems: () => CHAIN_LENGTHS.map(chainItem),
  isItem: (item) => parseChainItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const length = requireLength(item);
    const voice = pickVoice(config, rng);
    const range = rangeFor(config.register, voice);
    const allowed = chainIntervals(config);
    const dirSetting = stringParam(config, 'directions', 'mixed');
    const directions: readonly ('up' | 'down')[] =
      dirSetting === 'up' ? ['up'] : dirSetting === 'down' ? ['down'] : ['up', 'down'];

    const center = rangeCenter(range);
    const notes = [rng.int(center - 4, center + 4)];
    for (let i = 1; i < length; i++) {
      const prev = notes[i - 1] ?? center;
      const options: number[] = [];
      for (const id of allowed) {
        for (const d of directions) {
          const next = prev + (d === 'up' ? 1 : -1) * semitones(id);
          if (next >= range.low && next <= range.high) options.push(next);
        }
      }
      // Falls nichts passt (sehr enger Umfang): Richtung zur Mitte.
      notes.push(
        options.length > 0
          ? rng.pick(options)
          : prev + (prev > center ? -1 : 1) * semitones(allowed[0] ?? 'g2'),
      );
    }
    return { item, voice, notes, names: notes.map((n) => midiToNote(n)), steps: stepsOf(notes) };
  },

  example(item) {
    const notes = [...EXAMPLES[requireLength(item)]];
    return {
      item,
      voice: 'piano',
      notes,
      names: notes.map((n) => midiToNote(n)),
      steps: stepsOf(notes),
    };
  },

  choices: (config) => chainIntervals(config),

  solution: (q) => q.steps.map((s) => s.interval),

  evaluate(q, answer) {
    const hits = q.steps.filter((s, i) => answer[i] === s.interval).length;
    const score = q.steps.length > 0 ? hits / q.steps.length : 0;
    return { correct: hits === q.steps.length && answer.length === q.steps.length, score };
  },

  playback(q) {
    return {
      main: sequenceMusical(q.notes, 1),
      reference: toneMusical(q.notes[0] ?? 60),
      canArpeggiate: false,
      tempo: 80,
    };
  },

  answerPlayback(q, answer) {
    const first = q.notes[0];
    if (first === undefined) return null;
    const notes = [first];
    for (let i = 0; i < q.steps.length; i++) {
      const id = answer[i];
      const step = q.steps[i];
      if (id === undefined || step === undefined) break;
      notes.push((notes[i] ?? first) + (step.direction === 'up' ? 1 : -1) * semitones(id));
    }
    if (notes.some((n) => n < 21 || n > 108)) return null;
    return sequenceMusical(notes, 1);
  },

  similarity(a, b) {
    const x = parseChainItem(a);
    const y = parseChainItem(b);
    if (x === null || y === null) return 0;
    return 1 - Math.abs(x - y) / CHAIN_LENGTHS.length;
  },

  rtThresholdMs: (q) => 2500 * Math.max(1, q.steps.length),
};
