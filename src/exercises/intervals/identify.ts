import { intervalMusical, toneMusical } from '@/audio/plan';
import type { IntervalDirection, IntervalId } from '@/theory/intervals';
import type { NoteName } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  ALL_IDS,
  DIRECTIONS,
  intervalItem,
  intervalItems,
  intervalSimilarity,
  parseIntervalItem,
  semitones,
  sortBySize,
} from './items';
import { examplePlacement, placeInterval } from './place';

export interface IntervalQuestion extends BaseQuestion {
  interval: IntervalId;
  direction: IntervalDirection;
  low: number;
  high: number;
  lowName: NoteName;
  highName: NoteName;
}

const ALL_ITEMS = intervalItems(ALL_IDS, DIRECTIONS);

function requireItem(item: ItemKey) {
  const parsed = parseIntervalItem(item);
  if (!parsed) throw new Error(`Keine Intervall-Karte: ${item}`);
  return parsed;
}

/** Erster gespielter Ton (abwärts der obere). */
export function firstPitch(q: IntervalQuestion): number {
  return q.direction === 'down' ? q.high : q.low;
}

/**
 * Intervall erkennen: aufwärts, abwärts oder zusammen, von der Prime bis zur Doppeloktave.
 * Die Richtung steckt in der Karte; geantwortet wird nur mit dem Intervall.
 */
export const intervalIdentify: ExerciseLogic<IntervalQuestion, IntervalId> = {
  id: 'interval.identify',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...ALL_ITEMS],
  isItem: (item) => parseIntervalItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { interval, direction } = requireItem(item);
    const voice = pickVoice(config, rng);
    const placed = placeInterval(rng, config.register, voice, interval, direction);
    return { item, voice, interval, direction, ...placed };
  },

  example(item) {
    const { interval, direction } = requireItem(item);
    return { item, voice: 'piano', interval, direction, ...examplePlacement(interval, direction) };
  },

  choices(config: ExerciseConfig) {
    const ids = (config.answerItems ?? config.items)
      .map((item) => parseIntervalItem(item)?.interval)
      .filter((id): id is IntervalId => id !== undefined);
    return sortBySize(ids);
  },

  solution: (q) => q.interval,

  evaluate(q, answer) {
    const correct = answer === q.interval;
    return correct
      ? { correct, score: 1 }
      : {
          correct,
          score: 0,
          confusion: { expected: q.item, given: intervalItem(answer, q.direction) },
        };
  },

  playback(q) {
    return {
      main: intervalMusical(q.low, q.high, q.direction),
      reference: toneMusical(firstPitch(q)),
      canArpeggiate: q.direction === 'harmonic',
      tempo: 90,
    };
  },

  answerPlayback(q, answer) {
    const span = semitones(answer);
    const low = q.direction === 'down' ? q.high - span : q.low;
    const high = low + span;
    if (low < 21 || high > 108) return null;
    return intervalMusical(low, high, q.direction);
  },

  similarity(a, b) {
    const x = parseIntervalItem(a);
    const y = parseIntervalItem(b);
    if (!x || !y) return 0;
    const base = intervalSimilarity(x.interval, y.interval);
    return x.direction === y.direction ? base : base * 0.5;
  },

  rtThresholdMs: (q) => (q.direction === 'harmonic' ? 3500 : 3000),
};
