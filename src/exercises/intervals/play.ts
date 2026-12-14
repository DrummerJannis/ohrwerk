import { intervalMusical, sequenceMusical, toneMusical } from '@/audio/plan';
import { intervalBySemitones, isIntervalId, type IntervalId } from '@/theory/intervals';
import type { NoteName } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { intervalSimilarity, semitones, STEP_IDS } from './items';
import { examplePlacement, placeInterval } from './place';

export type PlayDirection = 'up' | 'down';
const PLAY_DIRECTIONS: readonly PlayDirection[] = ['up', 'down'];

/** Karte „Intervall nachspielen“, z. B. `intplay:r5:up`. */
export function playItem(id: IntervalId, direction: PlayDirection): ItemKey {
  return `intplay:${id}:${direction}`;
}

export function parsePlayItem(
  item: ItemKey,
): { interval: IntervalId; direction: PlayDirection } | null {
  const [kind, id, direction] = item.split(':');
  if (kind !== 'intplay' || id === undefined || direction === undefined) return null;
  if (!isIntervalId(id) || !STEP_IDS.includes(id)) return null;
  if (direction !== 'up' && direction !== 'down') return null;
  return { interval: id, direction };
}

export function playItems(ids: readonly IntervalId[], direction: PlayDirection): ItemKey[] {
  return ids.map((id) => playItem(id, direction));
}

export interface PlayQuestion extends BaseQuestion {
  interval: IntervalId;
  direction: PlayDirection;
  /** Vorgegebener erster Ton (wird auf der Klaviatur markiert). */
  start: number;
  startName: NoteName;
  /** Gesuchter zweiter Ton. */
  target: number;
  targetName: NoteName;
}

function requireItem(item: ItemKey) {
  const parsed = parsePlayItem(item);
  if (!parsed) throw new Error(`Keine Nachspiel-Karte: ${item}`);
  return parsed;
}

function toQuestion(
  item: ItemKey,
  voice: PlayQuestion['voice'],
  interval: IntervalId,
  direction: PlayDirection,
  placed: { low: number; high: number; lowName: NoteName; highName: NoteName },
): PlayQuestion {
  const up = direction === 'up';
  return {
    item,
    voice,
    interval,
    direction,
    start: up ? placed.low : placed.high,
    startName: up ? placed.lowName : placed.highName,
    target: up ? placed.high : placed.low,
    targetName: up ? placed.highName : placed.lowName,
  };
}

/** Intervall hören und den zweiten Ton auf der Klaviatur nachspielen. */
export const intervalPlay: ExerciseLogic<PlayQuestion, number> = {
  id: 'interval.play',
  answerMode: 'keyboard',
  supportsHearing: false,

  allItems: () => PLAY_DIRECTIONS.flatMap((d) => playItems(STEP_IDS, d)),
  isItem: (item) => parsePlayItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { interval, direction } = requireItem(item);
    const voice = pickVoice(config, rng);
    return toQuestion(
      item,
      voice,
      interval,
      direction,
      placeInterval(rng, config.register, voice, interval, direction),
    );
  },

  example(item) {
    const { interval, direction } = requireItem(item);
    return toQuestion(item, 'piano', interval, direction, examplePlacement(interval, direction));
  },

  choices: () => [],

  solution: (q) => q.target,

  evaluate(q, answer) {
    const correct = answer === q.target;
    if (correct) return { correct, score: 1 };
    const span = (answer - q.start) * (q.direction === 'up' ? 1 : -1);
    if (span >= 1 && span <= 12) {
      const given = intervalBySemitones(span).id;
      return {
        correct,
        score: 0,
        confusion: { expected: q.item, given: playItem(given, q.direction) },
      };
    }
    return { correct, score: 0 };
  },

  playback(q) {
    const span = semitones(q.interval);
    const low = q.direction === 'up' ? q.start : q.start - span;
    return {
      main: intervalMusical(low, low + span, q.direction),
      reference: toneMusical(q.start),
      canArpeggiate: false,
      tempo: 90,
    };
  },

  answerPlayback: (q, answer) => sequenceMusical([q.start, answer], 1.5),

  similarity(a, b) {
    const x = parsePlayItem(a);
    const y = parsePlayItem(b);
    if (!x || !y) return 0;
    const base = intervalSimilarity(x.interval, y.interval);
    return x.direction === y.direction ? base : base * 0.5;
  },

  rtThresholdMs: () => 5000,
};
