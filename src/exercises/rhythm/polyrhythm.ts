import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { pickItem, pickVoice, stringParam } from '../shared';
import type {
  AnswerMode,
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  ItemKey,
  TapAnswer,
  TapTask,
} from '../types';
import { clickNote, drumNote, toneNote } from './sound';
import {
  beatSeconds,
  gradeLane,
  isTapAnswer,
  laneScore,
  perfectTaps,
  tapReview,
  tapsOf,
  type LaneGrade,
} from './tapping';

/**
 * Polyrhythmen (Kurs „Rhythmus“): Oben (Holzblock) `a` gleichmäßige Schläge, unten (tiefer
 * Klavierton) `b` Schläge in derselben Zeit. Erkennen oder mit zwei Händen tappen
 * (links unten, rechts oben). Karten `rpoly:<a>:<b>`; Lektions-Parameter `input: 'tap'`.
 */
export const POLYRHYTHMS: readonly (readonly [number, number])[] = [
  [3, 2],
  [4, 3],
  [5, 4],
  [5, 3],
  [7, 4],
];

/** Tempo der unteren Schläge (BPM): einfache Verhältnisse etwas schneller. */
const TEMPO: Record<string, readonly [number, number]> = {
  '3:2': [66, 92],
  '4:3': [60, 84],
  '5:4': [54, 72],
  '5:3': [54, 72],
  '7:4': [50, 66],
};

const LISTEN_CYCLES = 4;
/** Beim Tappen: ein Durchgang zum Zuhören (Einzähler), dann drei zum Mittappen. */
const TAP_CYCLES = 3;

export type PolyInput = 'choice' | 'tap';

export interface RhythmPolyQuestion extends BaseQuestion {
  /** Schläge oben je Durchgang. */
  a: number;
  /** Schläge unten je Durchgang (= Schläge im Tempo). */
  b: number;
  tempo: number;
  input: PolyInput;
  /** Tiefer Ton der unteren Stimme. */
  low: number;
}

export function polyItem(a: number, b: number): ItemKey {
  return `rpoly:${String(a)}:${String(b)}`;
}

export function parsePolyItem(item: ItemKey): { a: number; b: number } | null {
  const [prefix, a, b, extra] = item.split(':');
  if (prefix !== 'rpoly' || extra !== undefined) return null;
  const pair = POLYRHYTHMS.find(([x, y]) => String(x) === a && String(y) === b);
  return pair ? { a: pair[0], b: pair[1] } : null;
}

/** Antwort im Auswahlmodus: `a:b`. */
export function polyValue(a: number, b: number): string {
  return `${String(a)}:${String(b)}`;
}

function parseValue(value: string): { a: number; b: number } | null {
  return parsePolyItem(`rpoly:${value}`);
}

function build(
  item: ItemKey,
  rng: Rng,
  input: PolyInput,
  voice: RhythmPolyQuestion['voice'],
): RhythmPolyQuestion {
  const pair = parsePolyItem(item);
  if (!pair) throw new Error(`Keine Polyrhythmus-Karte: ${item}`);
  const [low, high] = TEMPO[polyValue(pair.a, pair.b)] ?? [60, 80];
  return { item, voice, ...pair, tempo: rng.int(low, high), input, low: rng.pick([45, 48, 50]) };
}

/**
 * Beide Stimmen über `cycles` Durchgänge ab Schlag `start`, Schlussschlag auf der nächsten Eins.
 * Ein Durchgang dauert immer `q.b` Schläge; `a` und `b` sind die Schläge oben und unten darin.
 */
function bothVoices(
  q: RhythmPolyQuestion,
  pair: { a: number; b: number },
  cycles: number,
  start = 0,
  vel = 1,
): MusicalNote[] {
  const notes: MusicalNote[] = [];
  for (let c = 0; c < cycles; c++) {
    const at = start + c * q.b;
    for (let k = 0; k < pair.b; k++) {
      const beat = at + (k * q.b) / pair.b;
      notes.push(toneNote(beat, 0.4, q.low, (k === 0 ? 0.85 : 0.65) * vel, undefined, 'low'));
    }
    for (let k = 0; k < pair.a; k++) {
      const beat = at + (k * q.b) / pair.a;
      notes.push(drumNote(beat, 'woodblock', (k === 0 ? 0.9 : 0.7) * vel, 'high'));
    }
    notes.push(drumNote(at, 'kick', 0.55 * vel));
  }
  const end = start + cycles * q.b;
  notes.push(toneNote(end, 1, q.low, 0.85 * vel, undefined, 'low'));
  notes.push(drumNote(end, 'woodblock', 0.9 * vel, 'high'));
  notes.push(drumNote(end, 'kick', 0.55 * vel));
  return notes;
}

/** Zum Zuhören: vier Durchgänge. `pair` ersetzt das Verhältnis (für „Deine Antwort“). */
export function polyMusical(q: RhythmPolyQuestion, pair: { a: number; b: number } = q): Musical {
  return { notes: bothVoices(q, pair, LISTEN_CYCLES), length: LISTEN_CYCLES * q.b + 1 };
}

/** Ziele beim Tappen in Schlägen: Spur 0 = links (unten), Spur 1 = rechts (oben). */
export function polyTargets(q: RhythmPolyQuestion): [number[], number[]] {
  const low: number[] = [];
  const high: number[] = [];
  for (let c = 0; c < TAP_CYCLES; c++) {
    const at = q.b + c * q.b;
    for (let k = 0; k < q.b; k++) low.push(at + k);
    for (let k = 0; k < q.a; k++) high.push(at + (k * q.b) / q.a);
  }
  const end = q.b + TAP_CYCLES * q.b;
  low.push(end);
  high.push(end);
  return [low, high];
}

/** Toleranz: ein Drittel des kürzesten Abstands, 50–100 ms. */
export function polyTolerance(q: RhythmPolyQuestion): number {
  const shortest = (beatSeconds(q.tempo) * q.b) / q.a;
  return Math.min(0.1, Math.max(0.05, shortest / 3));
}

/** Einzähler: ein Durchgang mit beiden Stimmen, danach nur die Eins jedes Durchgangs. */
export function polyTapTask(q: RhythmPolyQuestion): TapTask {
  const notes = bothVoices(q, q, 1, 0, 0.9).filter((n) => n.beat < q.b);
  for (let c = 1; c <= TAP_CYCLES + 1; c++) notes.push(clickNote(c * q.b, true, 0.6));
  const end = q.b + TAP_CYCLES * q.b;
  const shortest = q.b / q.a;
  return {
    backing: { notes, length: end + 0.5 },
    tempo: q.tempo,
    from: q.b - shortest / 2,
    until: end + 0.5,
    hands: 2,
    countIn: q.b,
  };
}

function gradePoly(q: RhythmPolyQuestion, answer: TapAnswer): LaneGrade[] {
  const sec = beatSeconds(q.tempo);
  const tolerance = polyTolerance(q);
  return polyTargets(q).map((targets, hand) =>
    gradeLane(
      targets.map((t) => t * sec),
      tapsOf(answer, hand),
      tolerance,
    ),
  );
}

/** Bestanden: je Hand mindestens 85 % getroffen und höchstens ein überzähliger Tipp. */
export function polyTapResult(q: RhythmPolyQuestion, answer: TapAnswer) {
  const grades = gradePoly(q, answer);
  const correct = grades.every((g) => g.within >= g.total * 0.85 && g.extra <= 1);
  return { grades, correct, score: correct ? 1 : laneScore(grades) * 0.9 };
}

export const rhythmPolyrhythm: ExerciseLogic<RhythmPolyQuestion, string | TapAnswer> = {
  id: 'rhythm.polyrhythm',
  answerMode: 'choice',
  answerModeFor: (q): AnswerMode => (q.input === 'tap' ? 'tap' : 'choice'),
  supportsHearing: true,

  allItems: () => POLYRHYTHMS.map(([a, b]) => polyItem(a, b)),
  isItem: (item) => parsePolyItem(item) !== null,

  generate(config, rng, ctx) {
    const input = stringParam(config, 'input', 'choice') === 'tap' ? 'tap' : 'choice';
    return build(pickItem(config, rng, ctx), rng, input, pickVoice(config, rng));
  },

  example(item) {
    const q = build(item, createRng(8), 'choice', 'piano');
    const [low, high] = TEMPO[polyValue(q.a, q.b)] ?? [60, 80];
    return { ...q, tempo: Math.round((low + high) / 2) };
  },

  choices(config: ExerciseConfig, q) {
    if (q.input === 'tap') return [];
    const pairs = (config.answerItems ?? config.items)
      .map(parsePolyItem)
      .filter((p): p is { a: number; b: number } => p !== null)
      .map((p) => polyValue(p.a, p.b));
    return POLYRHYTHMS.map(([a, b]) => polyValue(a, b)).filter((v) => pairs.includes(v));
  },

  solution(q) {
    if (q.input !== 'tap') return polyValue(q.a, q.b);
    const sec = beatSeconds(q.tempo);
    const [low, high] = polyTargets(q);
    const targets = [...low, ...high].map((t) => t * sec);
    return perfectTaps(targets, [...low.map(() => 0), ...high.map(() => 1)]);
  },

  evaluate(q, answer) {
    if (q.input === 'tap') {
      if (!isTapAnswer(answer)) return { correct: false, score: 0 };
      const result = polyTapResult(q, answer);
      return { correct: result.correct, score: result.score };
    }
    if (typeof answer !== 'string') return { correct: false, score: 0 };
    const correct = answer === polyValue(q.a, q.b);
    if (correct) return { correct, score: 1 };
    const given = parseValue(answer);
    if (!given) return { correct, score: 0 };
    return {
      correct,
      score: 0,
      confusion: { expected: q.item, given: polyItem(given.a, given.b) },
    };
  },

  playback(q) {
    return { main: polyMusical(q), canArpeggiate: false, tempo: q.tempo };
  },

  answerPlayback(q, answer) {
    if (isTapAnswer(answer)) {
      const sec = beatSeconds(q.tempo);
      const notes: MusicalNote[] = polyTapTask(q).backing.notes.filter((n) => n.beat < q.b);
      answer.taps.forEach((t, i) => {
        const beat = t / sec;
        if (answer.hands[i] === 1) notes.push(drumNote(beat, 'woodblock', 0.85, 'tap'));
        else notes.push(toneNote(beat, 0.4, q.low, 0.8, undefined, 'tap'));
      });
      return { notes, length: Math.max(...notes.map((n) => n.beat)) + 1 };
    }
    if (typeof answer !== 'string') return null;
    const given = parseValue(answer);
    // Das gewählte Verhältnis in derselben Durchgangslänge.
    return given ? polyMusical(q, given) : null;
  },

  tapTask: (q) => (q.input === 'tap' ? polyTapTask(q) : null),

  tapReview(q, answer) {
    if (q.input !== 'tap' || !isTapAnswer(answer)) return null;
    const task = polyTapTask(q);
    return tapReview(
      {
        tempo: q.tempo,
        from: task.from,
        until: task.until,
        beatStep: q.b / q.a,
        barLength: q.b,
      },
      polyTapResult(q, answer).grades,
      polyTolerance(q),
    );
  },

  similarity(a, b) {
    const x = parsePolyItem(a);
    const y = parsePolyItem(b);
    if (!x || !y) return 0;
    if (x.a === y.a && x.b === y.b) return 1;
    if (x.a === y.a || x.b === y.b) return 0.6;
    return 0.3;
  },

  rtThresholdMs: (q) => (q.input === 'tap' ? 60_000 : 12_000),
};
