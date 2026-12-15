import type { Rng } from '@/generators/rng';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { isChordTone, retry, stepMidi, twoChords, withVoiceAlone } from './shared';

/** Wohin die Mittelstimme geht. */
export const MIDDLE_DIRECTIONS = ['up', 'same', 'down'] as const;
export type MiddleDirection = (typeof MIDDLE_DIRECTIONS)[number];

/** Karte „Mittelstimme“, z. B. `middle:up`. */
export function middleItem(direction: MiddleDirection): ItemKey {
  return `middle:${direction}`;
}

export function parseMiddleItem(item: ItemKey): MiddleDirection | null {
  const [kind, direction, rest] = item.split(':');
  if (kind !== 'middle' || rest !== undefined) return null;
  return (MIDDLE_DIRECTIONS as readonly string[]).includes(direction ?? '')
    ? (direction as MiddleDirection)
    : null;
}

export interface MiddleVoiceQuestion extends BaseQuestion {
  direction: MiddleDirection;
  /** Dreistimmige Klänge von unten (MIDI). */
  first: number[];
  second: number[];
}

const LOW_RANGE = { low: 50, high: 65 };
const TOP_LIMIT = 79;
const ROOTS = [0, 1, 3, 4, 5];

/** Nächster Akkordton über `step` (eng) oder der übernächste (weit). */
function above(root: number, step: number, skip: boolean): number {
  let n = step + 1;
  let found = 0;
  for (;;) {
    if (isChordTone(root, n)) {
      if (!skip || found === 1) return n;
      found++;
    }
    n++;
  }
}

function firstChord(rng: Rng, tonic: number, root: number): number[] | null {
  const lows: number[] = [];
  for (let s = -6; s <= 6; s++) {
    const midi = stepMidi(tonic, s);
    if (isChordTone(root, s) && midi >= LOW_RANGE.low && midi <= LOW_RANGE.high) lows.push(s);
  }
  if (lows.length === 0) return null;
  const low = rng.pick(lows);
  const middle = above(root, low, rng.chance(0.3));
  const top = above(root, middle, rng.chance(0.3));
  return stepMidi(tonic, top) <= TOP_LIMIT ? [low, middle, top] : null;
}

const MOVES: Record<MiddleDirection, readonly number[]> = {
  up: [1, 2],
  same: [0],
  down: [-1, -2],
};

/**
 * Zweiter Klang: ein anderer leitereigener Dreiklang, jede Stimme höchstens eine Terz weit.
 * Die Mittelstimme geht in die gefragte Richtung, mindestens eine Außenstimme bewegt sich.
 */
function secondChord(
  rng: Rng,
  tonic: number,
  root: number,
  first: readonly number[],
  direction: MiddleDirection,
): number[] | null {
  const [low = 0, middle = 0, top = 0] = first;
  const options: { steps: number[]; weight: number }[] = [];
  for (const next of ROOTS.filter((r) => r !== root)) {
    const near = (s: number) =>
      [-2, -1, 0, 1, 2].map((d) => s + d).filter((n) => isChordTone(next, n));
    const middles = MOVES[direction].map((d) => middle + d).filter((n) => isChordTone(next, n));
    for (const l of near(low))
      for (const m of middles)
        for (const u of near(top)) {
          if (l === low && u === top) continue;
          const midi = [l, m, u].map((s) => stepMidi(tonic, s));
          const [a = 0, b = 0, c = 0] = midi;
          if (b - a < 2 || c - b < 2 || c > TOP_LIMIT) continue;
          options.push({ steps: [l, m, u], weight: l !== low && u !== top ? 2 : 1 });
        }
  }
  if (options.length === 0) return null;
  return rng.weighted(
    options.map((o) => o.steps),
    options.map((o) => o.weight),
  );
}

function requireItem(item: ItemKey): MiddleDirection {
  const direction = parseMiddleItem(item);
  if (!direction) throw new Error(`Keine Mittelstimmen-Karte: ${item}`);
  return direction;
}

/** Beispiele in C-Dur ab C-Dur-Akkord (c¹ e¹ g¹), Stufen über c¹. */
const EXAMPLE_FIRST = [0, 2, 4];
const EXAMPLE_SECOND: Record<MiddleDirection, number[]> = {
  up: [0, 3, 5],
  same: [-2, 2, 5],
  down: [-1, 1, 4],
};

/**
 * Drei Stimmen, zwei Klänge: Die Außenstimmen bewegen sich, wohin geht die Mittelstimme
 * (hinauf, hinunter oder liegen bleiben)?
 */
export const polyMiddleVoice: ExerciseLogic<MiddleVoiceQuestion, ItemKey> = {
  id: 'poly.middleVoice',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => MIDDLE_DIRECTIONS.map(middleItem),
  isItem: (item) => parseMiddleItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const direction = requireItem(item);
    const voice = pickVoice(config, rng);
    return retry(
      300,
      () => {
        const tonic = rng.int(55, 64);
        const root = rng.pick(ROOTS);
        const first = firstChord(rng, tonic, root);
        if (!first) return null;
        const second = secondChord(rng, tonic, root, first, direction);
        if (!second) return null;
        return {
          item,
          voice,
          direction,
          first: first.map((s) => stepMidi(tonic, s)),
          second: second.map((s) => stepMidi(tonic, s)),
        };
      },
      () => polyMiddleVoice.example(item),
    );
  },

  example(item) {
    const direction = requireItem(item);
    return {
      item,
      voice: 'piano',
      direction,
      first: EXAMPLE_FIRST.map((s) => stepMidi(60, s)),
      second: EXAMPLE_SECOND[direction].map((s) => stepMidi(60, s)),
    };
  },

  choices(config: ExerciseConfig) {
    const listed = config.answerItems ?? config.items;
    return MIDDLE_DIRECTIONS.map(middleItem).filter((item) => listed.includes(item));
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseMiddleItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    const main = twoChords(q.first, q.second, 2);
    return {
      main,
      canArpeggiate: false,
      tempo: 76,
      solution: withVoiceAlone(main, [q.first[1] ?? 60, q.second[1] ?? 60]),
    };
  },

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseMiddleItem(a);
    const y = parseMiddleItem(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    return x === 'same' || y === 'same' ? 0.4 : 0.5;
  },

  rtThresholdMs: () => 4000,
};
