import { intervalMusical } from '@/audio/plan';
import { intervalBySemitones, type IntervalDirection, type IntervalId } from '@/theory/intervals';
import { joinMusical, pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { isDirection } from './items';
import { placeInterval, spellPlaced, type PlacedInterval } from './place';

export type CompareLevel = 'far' | 'mid' | 'near' | 'close';
export type CompareAnswer = 'first' | 'second';

/** Schwierigkeitsstufen nach Halbtonunterschied der beiden Intervalle. */
export const COMPARE_LEVELS: Record<CompareLevel, { min: number; max: number }> = {
  far: { min: 5, max: 8 },
  mid: { min: 3, max: 4 },
  near: { min: 2, max: 2 },
  close: { min: 1, max: 1 },
};
const LEVEL_ORDER: readonly CompareLevel[] = ['far', 'mid', 'near', 'close'];

export function compareItem(level: CompareLevel): ItemKey {
  return `intcmp:${level}`;
}

export function parseCompareItem(item: ItemKey): CompareLevel | null {
  const [kind, level] = item.split(':');
  if (kind !== 'intcmp' || level === undefined) return null;
  return (LEVEL_ORDER as readonly string[]).includes(level) ? (level as CompareLevel) : null;
}

export interface ComparePart extends PlacedInterval {
  interval: IntervalId;
}

export interface CompareQuestion extends BaseQuestion {
  direction: IntervalDirection;
  first: ComparePart;
  second: ComparePart;
}

function requireLevel(item: ItemKey): CompareLevel {
  const level = parseCompareItem(item);
  if (!level) throw new Error(`Keine Vergleichs-Karte: ${item}`);
  return level;
}

function partMusical(part: ComparePart, direction: IntervalDirection) {
  return intervalMusical(part.low, part.high, direction);
}

function biggerPart(q: CompareQuestion): CompareAnswer {
  return q.first.high - q.first.low > q.second.high - q.second.low ? 'first' : 'second';
}

/** Größer oder kleiner: Welches von zwei Intervallen ist größer? */
export const intervalCompare: ExerciseLogic<CompareQuestion, CompareAnswer> = {
  id: 'interval.compare',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => LEVEL_ORDER.map(compareItem),
  isItem: (item) => parseCompareItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { min, max } = COMPARE_LEVELS[requireLevel(item)];
    const diff = rng.int(min, max);
    const small = rng.int(1, 12 - diff);
    const sizes = rng.shuffle([small, small + diff]);
    const setting = stringParam(config, 'direction', 'up');
    const direction: IntervalDirection =
      setting === 'mixed'
        ? rng.pick(['up', 'down', 'harmonic'] as const)
        : isDirection(setting)
          ? setting
          : 'up';
    const voice = pickVoice(config, rng);
    const [a, b] = sizes.map((s) => {
      const interval = intervalBySemitones(s).id;
      return { interval, ...placeInterval(rng, config.register, voice, interval, direction) };
    }) as [ComparePart, ComparePart];
    return { item, voice, direction, first: a, second: b };
  },

  example(item) {
    const { min } = COMPARE_LEVELS[requireLevel(item)];
    const small = intervalBySemitones(3).id;
    const big = intervalBySemitones(3 + min).id;
    return {
      item,
      voice: 'piano',
      direction: 'up',
      first: { interval: small, ...spellPlaced('C4', small, 'up') },
      second: { interval: big, ...spellPlaced('D4', big, 'up') },
    };
  },

  choices: () => ['first', 'second'],

  solution: biggerPart,

  evaluate(q, answer) {
    const correct = answer === biggerPart(q);
    return { correct, score: correct ? 1 : 0 };
  },

  playback(q) {
    return {
      main: joinMusical([partMusical(q.first, q.direction), partMusical(q.second, q.direction)], 1),
      canArpeggiate: q.direction === 'harmonic',
      tempo: 90,
    };
  },

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseCompareItem(a);
    const y = parseCompareItem(b);
    if (!x || !y) return 0;
    return 1 - Math.abs(LEVEL_ORDER.indexOf(x) - LEVEL_ORDER.indexOf(y)) / LEVEL_ORDER.length;
  },

  rtThresholdMs: () => 3000,
};
