import { PITCHED_VOICES, type PitchedVoice } from '@/audio/types';
import { isIntervalId, type IntervalDirection, type IntervalId } from '@/theory/intervals';
import { CHAIN_LENGTHS, chainItem, type ChainLength } from './intervals/chain';
import { compareItem, type CompareLevel } from './intervals/compare';
import { intervalIdentify } from './intervals/identify';
import { DIRECTIONS, STEP_IDS, intervalItems, sortBySize } from './intervals/items';
import { playItems } from './intervals/play';
import type { SessionSpec } from './runner/session';
import type { ExerciseConfig, ExerciseId, ItemKey, Register } from './types';

/** Freies Üben: was eingestellt werden kann und wie daraus eine Sitzung wird. */

export const PRACTICE_EXERCISES = [
  'interval.identify',
  'interval.compare',
  'interval.play',
  'interval.chain',
] as const satisfies readonly ExerciseId[];
export type PracticeExercise = (typeof PRACTICE_EXERCISES)[number];

export type PracticeVoice = PitchedVoice | 'default' | 'mixed';
export const PRACTICE_VOICES: readonly PracticeVoice[] = ['default', 'mixed', ...PITCHED_VOICES];
/** „Gemischt“: die gut unterscheidbaren Klangfarben ohne Bass und Fläche. */
export const MIXED_VOICES: readonly PitchedVoice[] = ['piano', 'epiano', 'organ', 'sine'];

export const PRACTICE_COUNTS = [10, 20, 30, 50] as const;
export const REGISTERS: readonly Register[] = ['narrow', 'normal', 'wide'];
export const LEVELS: readonly CompareLevel[] = ['far', 'mid', 'near', 'close'];

export interface PracticeConfig {
  exercise: PracticeExercise;
  intervals: IntervalId[];
  directions: IntervalDirection[];
  levels: CompareLevel[];
  chainLengths: ChainLength[];
  voice: PracticeVoice;
  register: Register;
  count: number;
}

export const DEFAULT_PRACTICE: PracticeConfig = {
  exercise: 'interval.identify',
  intervals: ['g3', 'r4', 'r5', 'r8'],
  directions: ['up'],
  levels: ['far', 'mid'],
  chainLengths: [3, 4],
  voice: 'default',
  register: 'normal',
  count: 20,
};

/** Welche Richtungen die Übung kennt. */
export function practiceDirections(exercise: PracticeExercise): readonly IntervalDirection[] {
  return exercise === 'interval.play' || exercise === 'interval.chain'
    ? ['up', 'down']
    : DIRECTIONS;
}

/** Welche Intervalle die Übung kennt (Nachspielen und Ketten: kleine Sekunde bis Oktave). */
export function practiceIntervalChoices(
  exercise: PracticeExercise,
  all: readonly IntervalId[],
): IntervalId[] {
  if (exercise === 'interval.play' || exercise === 'interval.chain') {
    return all.filter((id) => STEP_IDS.includes(id));
  }
  return [...all];
}

function filterList<T>(raw: unknown, allowed: readonly T[]): T[] | null {
  if (!Array.isArray(raw)) return null;
  return allowed.filter((value) => raw.includes(value));
}

/** Liest eine gespeicherte Einstellung robust ein (fehlende oder alte Felder → Standard). */
export function sanitizePracticeConfig(raw: unknown): PracticeConfig {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const exercise =
    PRACTICE_EXERCISES.find((e) => e === input.exercise) ?? DEFAULT_PRACTICE.exercise;
  const intervals = Array.isArray(input.intervals)
    ? sortBySize(
        input.intervals.filter((v): v is IntervalId => typeof v === 'string' && isIntervalId(v)),
      )
    : DEFAULT_PRACTICE.intervals;
  const count =
    typeof input.count === 'number' && (PRACTICE_COUNTS as readonly number[]).includes(input.count)
      ? input.count
      : DEFAULT_PRACTICE.count;
  return {
    exercise,
    intervals,
    directions: filterList(input.directions, DIRECTIONS) ?? DEFAULT_PRACTICE.directions,
    levels: filterList(input.levels, LEVELS) ?? DEFAULT_PRACTICE.levels,
    chainLengths: filterList(input.chainLengths, CHAIN_LENGTHS) ?? DEFAULT_PRACTICE.chainLengths,
    voice: PRACTICE_VOICES.find((v) => v === input.voice) ?? DEFAULT_PRACTICE.voice,
    register: REGISTERS.find((r) => r === input.register) ?? DEFAULT_PRACTICE.register,
    count,
  };
}

export type PracticeProblem = 'needTwo' | 'needOne' | 'needLevel' | 'needLength';

function activeIntervals(config: PracticeConfig): IntervalId[] {
  return practiceIntervalChoices(config.exercise, config.intervals);
}

function activeDirections(config: PracticeConfig): IntervalDirection[] {
  const allowed = practiceDirections(config.exercise);
  return config.directions.filter((d) => allowed.includes(d));
}

/** Was noch fehlt, damit die Sitzung starten kann (null = alles gut). */
export function practiceProblem(config: PracticeConfig): PracticeProblem | null {
  const directions = activeDirections(config).length;
  switch (config.exercise) {
    case 'interval.identify':
      return activeIntervals(config).length >= 2 && directions > 0 ? null : 'needTwo';
    case 'interval.play':
      return activeIntervals(config).length >= 1 && directions > 0 ? null : 'needOne';
    case 'interval.chain':
      if (activeIntervals(config).length < 2 || directions === 0) return 'needTwo';
      return config.chainLengths.length > 0 ? null : 'needLength';
    case 'interval.compare':
      if (directions === 0) return 'needOne';
      return config.levels.length > 0 ? null : 'needLevel';
  }
}

function singleOrMixed(directions: readonly IntervalDirection[]): string {
  return directions.length === 1 ? (directions[0] ?? 'mixed') : 'mixed';
}

function practiceItems(config: PracticeConfig): ItemKey[] {
  const ids = activeIntervals(config);
  const directions = activeDirections(config);
  switch (config.exercise) {
    case 'interval.identify':
      return intervalItems(ids, directions).filter((item) => intervalIdentify.isItem(item));
    case 'interval.play':
      return directions.flatMap((d) => (d === 'harmonic' ? [] : playItems(ids, d)));
    case 'interval.chain':
      return [...config.chainLengths].sort((a, b) => a - b).map(chainItem);
    case 'interval.compare':
      return LEVELS.filter((l) => config.levels.includes(l)).map(compareItem);
  }
}

export function practiceVoices(voice: PracticeVoice, defaultVoice: PitchedVoice): PitchedVoice[] {
  if (voice === 'default') return [defaultVoice];
  if (voice === 'mixed') return [...MIXED_VOICES];
  return [voice];
}

/** Baut die Sitzung zum freien Üben. Wirft, wenn die Einstellung unvollständig ist. */
export function practiceSessionSpec(
  config: PracticeConfig,
  defaultVoice: PitchedVoice,
  seed: number,
): SessionSpec {
  const problem = practiceProblem(config);
  if (problem) throw new Error(`Unvollständige Übungseinstellung: ${problem}`);
  const directions = activeDirections(config);
  const params: ExerciseConfig['params'] =
    config.exercise === 'interval.chain'
      ? { intervals: activeIntervals(config), directions: singleOrMixed(directions) }
      : config.exercise === 'interval.compare'
        ? { direction: singleOrMixed(directions) }
        : undefined;
  return {
    parts: [
      {
        exercise: config.exercise,
        config: {
          items: practiceItems(config),
          voices: practiceVoices(config.voice, defaultVoice),
          register: config.register,
          ...(params ? { params } : {}),
        },
      },
    ],
    count: config.count,
    seed,
    retryWrong: true,
    passAt: 0.8,
    tempo: false,
    rtGoalMs: null,
    maxReplays: null,
    allowSlower: true,
  };
}
