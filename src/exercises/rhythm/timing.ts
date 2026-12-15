import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { tendency, timingStats, type TimingStats } from '@/theory/timing';
import { pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey, TapAnswer, TapTask } from '../types';
import {
  beatSeconds,
  gradeLane,
  isTapAnswer,
  laneScore,
  perfectTaps,
  tapReview,
  type LaneGrade,
} from './tapping';

/**
 * Timing (Kurs „Rhythmus“): zum Klick oder Groove mittappen. Ausgewertet werden mittlere
 * Abweichung (eilen oder schleppen) und Streuung in Millisekunden.
 * Karten `rtime:<Art>`; Genauigkeit über den Lektions-Parameter `precision`.
 */
export type TimingKind = 'click' | 'groove' | 'eighths' | 'offbeat' | 'gap';
export const TIMING_KINDS: readonly TimingKind[] = ['click', 'groove', 'eighths', 'offbeat', 'gap'];

/** `pulse`: Puls finden (großzügig), `tight`: Timing-Präzision (streng). */
export type TimingPrecision = 'pulse' | 'tight';

export const TIMING_LIMITS: Record<
  TimingPrecision,
  { meanMs: number; sdMs: number; hitRate: number; tolerance: number }
> = {
  pulse: { meanMs: 45, sdMs: 50, hitRate: 0.85, tolerance: 0.12 },
  tight: { meanMs: 20, sdMs: 25, hitRate: 0.95, tolerance: 0.06 },
};

export interface RhythmTimingQuestion extends BaseQuestion {
  kind: TimingKind;
  tempo: number;
  /** Takte zum Mittappen (4/4), nach einem Takt Einzähler. */
  bars: number;
  precision: TimingPrecision;
}

const BEATS_PER_BAR = 4;

export function timingItem(kind: TimingKind): ItemKey {
  return `rtime:${kind}`;
}

export function parseTimingItem(item: ItemKey): TimingKind | null {
  const [prefix, kind, extra] = item.split(':');
  if (prefix !== 'rtime' || extra !== undefined) return null;
  return TIMING_KINDS.find((k) => k === kind) ?? null;
}

function requireKind(item: ItemKey): TimingKind {
  const kind = parseTimingItem(item);
  if (!kind) throw new Error(`Keine Timing-Karte: ${item}`);
  return kind;
}

/** Tempo-Bereiche: Achtel und Offbeats etwas ruhiger. */
function tempoRange(kind: TimingKind, precision: TimingPrecision): [number, number] {
  const slow = kind === 'eighths' || kind === 'offbeat';
  if (precision === 'tight') return slow ? [70, 104] : [72, 132];
  return slow ? [72, 96] : [80, 112];
}

function build(
  item: ItemKey,
  rng: Rng,
  precision: TimingPrecision,
  voice: RhythmTimingQuestion['voice'],
): RhythmTimingQuestion {
  const kind = requireKind(item);
  const [low, high] = tempoRange(kind, precision);
  return { item, voice, kind, tempo: rng.int(low, high), bars: 4, precision };
}

/** Wo getappt werden soll, in Schlägen ab dem Einzähler (Takt 0). */
export function timingTargets(q: RhythmTimingQuestion): number[] {
  const start = BEATS_PER_BAR;
  const beats = q.bars * BEATS_PER_BAR;
  const targets: number[] = [];
  for (let b = 0; b < beats; b++) {
    if (q.kind === 'offbeat') targets.push(start + b + 0.5);
    else targets.push(start + b);
    if (q.kind === 'eighths') targets.push(start + b + 0.5);
  }
  // Lücke: Nach der Stille zeigt der Klick auf der nächsten Eins, wo du gelandet bist.
  if (q.kind === 'gap') targets.push(start + beats);
  return targets;
}

function click(beat: number, accent: boolean, vel = 1): MusicalNote {
  return {
    beat,
    beats: 0.1,
    pitch: 60,
    voice: accent ? 'clickAccent' : 'click',
    bus: 'metronome',
    vel: (accent ? 0.9 : 0.65) * vel,
    tag: 'pulse',
  };
}

function drum(beat: number, voice: 'kick' | 'snare' | 'hihat', vel: number): MusicalNote {
  return { beat, beats: 0.2, pitch: 60, voice, vel, tag: 'groove' };
}

/** Was beim Tappen klingt: ein Takt Einzähler, dann Klick oder Groove. */
export function timingBacking(q: RhythmTimingQuestion): Musical {
  const notes: MusicalNote[] = [];
  for (let b = 0; b < BEATS_PER_BAR; b++) notes.push(click(b, b === 0));
  const beats = q.bars * BEATS_PER_BAR;
  for (let b = 0; b < beats; b++) {
    const beat = BEATS_PER_BAR + b;
    const bar = Math.floor(b / BEATS_PER_BAR);
    if (q.kind === 'groove') {
      const inBar = b % BEATS_PER_BAR;
      notes.push(drum(beat, inBar % 2 === 0 ? 'kick' : 'snare', inBar % 2 === 0 ? 0.85 : 0.75));
      notes.push(drum(beat, 'hihat', 0.45));
      notes.push(drum(beat + 0.5, 'hihat', 0.3));
    } else if (q.kind === 'gap') {
      // Zwei Takte Klick, dann zwei Takte Stille.
      if (bar < 2) notes.push(click(beat, b % BEATS_PER_BAR === 0));
    } else {
      notes.push(click(beat, b % BEATS_PER_BAR === 0, 0.8));
    }
  }
  if (q.kind === 'gap') notes.push(click(BEATS_PER_BAR + beats, true));
  return { notes, length: BEATS_PER_BAR + beats + (q.kind === 'gap' ? 1 : 0) };
}

export function timingTask(q: RhythmTimingQuestion): TapTask {
  const targets = timingTargets(q);
  return {
    backing: timingBacking(q),
    tempo: q.tempo,
    from: BEATS_PER_BAR - 0.5,
    until: (targets.at(-1) ?? BEATS_PER_BAR) + 0.5,
    hands: 1,
    countIn: BEATS_PER_BAR,
  };
}

function targetSeconds(q: RhythmTimingQuestion): number[] {
  const sec = beatSeconds(q.tempo);
  return timingTargets(q).map((b) => b * sec);
}

export function gradeTiming(q: RhythmTimingQuestion, answer: TapAnswer): LaneGrade {
  return gradeLane(targetSeconds(q), answer.taps, TIMING_LIMITS[q.precision].tolerance);
}

/** Ergebnis in Worten: getroffen, Mittel, Streuung, Tendenz. */
export interface TimingResult {
  hits: number;
  total: number;
  extra: number;
  stats: TimingStats | null;
  tendency: ReturnType<typeof tendency> | null;
  correct: boolean;
  /** Anteil für die Statistik (Treffer in der Toleranz). */
  score: number;
}

export function timingResult(q: RhythmTimingQuestion, answer: TapAnswer): TimingResult {
  const grade = gradeTiming(q, answer);
  const limits = TIMING_LIMITS[q.precision];
  const hits = grade.lane.alignment.pairs.length;
  const stats = timingStats(grade.lane.alignment.pairs.map((p) => p.offset));
  const correct =
    stats !== null &&
    hits / grade.total >= limits.hitRate &&
    grade.extra <= 1 &&
    Math.abs(stats.meanMs) <= limits.meanMs &&
    stats.sdMs <= limits.sdMs;
  return {
    hits,
    total: grade.total,
    extra: grade.extra,
    stats,
    tendency: stats ? tendency(stats.meanMs) : null,
    correct,
    score: correct ? 1 : laneScore([grade]) * 0.9,
  };
}

export const rhythmTiming: ExerciseLogic<RhythmTimingQuestion, TapAnswer> = {
  id: 'rhythm.timing',
  answerMode: 'tap',
  supportsHearing: false,

  allItems: () => TIMING_KINDS.map(timingItem),
  isItem: (item) => parseTimingItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const precision = stringParam(config, 'precision', 'pulse') === 'tight' ? 'tight' : 'pulse';
    return build(item, rng, precision, pickVoice(config, rng));
  },

  example(item) {
    return { ...build(item, createRng(5), 'pulse', 'piano'), tempo: 90 };
  },

  choices: () => [],

  solution: (q) => perfectTaps(targetSeconds(q)),

  evaluate(q, answer) {
    if (!isTapAnswer(answer)) return { correct: false, score: 0 };
    const result = timingResult(q, answer);
    return { correct: result.correct, score: result.score };
  },

  playback(q) {
    // Nichts vorzuspielen: Die Begleitung klingt beim Tappen.
    return { main: timingBacking(q), canArpeggiate: false, tempo: q.tempo, autoPlay: false };
  },

  answerPlayback(q, answer) {
    if (!isTapAnswer(answer)) return null;
    const sec = beatSeconds(q.tempo);
    const notes: MusicalNote[] = timingBacking(q).notes.filter((n) => n.beat < BEATS_PER_BAR);
    for (const t of answer.taps) {
      if (t >= 0)
        notes.push({ beat: t / sec, beats: 0.1, pitch: 60, voice: 'woodblock', vel: 0.8 });
    }
    return { notes, length: Math.max(...notes.map((n) => n.beat)) + 0.5 };
  },

  tapTask: (q) => timingTask(q),

  tapReview(q, answer) {
    if (!isTapAnswer(answer)) return null;
    const task = timingTask(q);
    return tapReview(
      { tempo: q.tempo, from: task.from, until: task.until, beatStep: 1, barLength: BEATS_PER_BAR },
      [gradeTiming(q, answer)],
      TIMING_LIMITS[q.precision].tolerance,
    );
  },

  similarity(a, b) {
    const x = parseTimingItem(a);
    const y = parseTimingItem(b);
    if (!x || !y) return 0;
    return x === y ? 1 : 0.4;
  },

  rtThresholdMs: () => 60_000,
};
