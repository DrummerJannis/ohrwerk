import { createRng, type Rng } from '@/generators/rng';
import { isIntervalId, type IntervalId } from '@/theory/intervals';
import { intervalSimilarity, semitones, STEP_IDS } from '../intervals/items';
import { pickItem, pickVoice } from '../shared';
import type {
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  GenContext,
  ItemKey,
  SingAnswer,
} from '../types';
import {
  freeTask,
  itemParts,
  notesMusical,
  placeInSpan,
  SING_TEMPO,
  singBase,
  voiceSpanOf,
} from './shared';

export type SingDirection = 'up' | 'down';
export const SING_DIRECTIONS: readonly SingDirection[] = ['up', 'down'];

/** Singbare Intervalle: kleine Sekunde bis Oktave. */
export const SING_INTERVAL_IDS: readonly IntervalId[] = STEP_IDS;

/**
 * Zwei Varianten: `sing.interval` (Kurs „Singen“) singt Startton und Zielton,
 * `interval.sing` (Kurs „Intervalle“) singt nur den Zielton zum gehörten Startton.
 */
export type SingIntervalVariant = 'both' | 'target';

const PREFIX: Record<SingIntervalVariant, string> = { both: 'sint', target: 'isng' };

export function singIntervalItem(
  variant: SingIntervalVariant,
  id: IntervalId,
  direction: SingDirection,
): ItemKey {
  return `${PREFIX[variant]}:${id}:${direction}`;
}

export function parseSingIntervalItem(
  item: ItemKey,
): { variant: SingIntervalVariant; interval: IntervalId; direction: SingDirection } | null {
  for (const variant of ['both', 'target'] as const) {
    const parts = itemParts(item, PREFIX[variant]);
    if (!parts) continue;
    const [id, direction] = parts;
    if (parts.length !== 2 || id === undefined || !isIntervalId(id)) return null;
    if (!SING_INTERVAL_IDS.includes(id)) return null;
    if (direction !== 'up' && direction !== 'down') return null;
    return { variant, interval: id, direction };
  }
  return null;
}

export interface SingIntervalQuestion extends BaseQuestion {
  interval: IntervalId;
  direction: SingDirection;
  /** Gehörter Startton und gesuchter Zielton (MIDI). */
  start: number;
  target: number;
  variant: SingIntervalVariant;
}

function build(
  variant: SingIntervalVariant,
  item: ItemKey,
  rng: Rng,
  config: ExerciseConfig | null,
  ctx?: GenContext,
): SingIntervalQuestion {
  const parsed = parseSingIntervalItem(item);
  if (parsed?.variant !== variant) throw new Error(`Keine Intervall-Singkarte: ${item}`);
  const size = semitones(parsed.interval) * (parsed.direction === 'up' ? 1 : -1);
  const start = placeInSpan(rng, [size], voiceSpanOf(ctx));
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    interval: parsed.interval,
    direction: parsed.direction,
    start,
    target: start + size,
    variant,
  };
}

function makeLogic(
  id: string,
  variant: SingIntervalVariant,
): ExerciseLogic<SingIntervalQuestion, SingAnswer> {
  const task = (q: SingIntervalQuestion) =>
    freeTask(variant === 'both' ? [q.start, q.target] : [q.target]);
  const items = SING_DIRECTIONS.flatMap((d) =>
    SING_INTERVAL_IDS.map((iv) => singIntervalItem(variant, iv, d)),
  );
  return {
    id,
    ...singBase(task),
    allItems: () => [...items],
    isItem: (item) => parseSingIntervalItem(item)?.variant === variant,
    generate: (config, rng, ctx) => build(variant, pickItem(config, rng, ctx), rng, config, ctx),
    example: (item) => build(variant, item, createRng(1301), null),
    playback: (q) => ({
      main: notesMusical([q.start], 2),
      reference: notesMusical([q.start], 2),
      solution: notesMusical([q.start, q.target], 1.5),
      canArpeggiate: false,
      tempo: SING_TEMPO,
    }),
    similarity: (a, b) => {
      const x = parseSingIntervalItem(a);
      const y = parseSingIntervalItem(b);
      if (!x || !y) return 0;
      if (a === b) return 1;
      const s = intervalSimilarity(x.interval, y.interval);
      return x.direction === y.direction ? s : s * 0.5;
    },
  };
}

export const singInterval = makeLogic('sing.interval', 'both');
export const intervalSing = makeLogic('interval.sing', 'target');
