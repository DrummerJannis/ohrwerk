import { pickItem, pickVoice } from '../shared';
import type { ExerciseLogic, ItemKey } from '../types';
import {
  ENG_RT_MS,
  engPlayback,
  evaluateAnswer,
  exampleSource,
  onSide,
  pickSource,
  type EngQuestion,
} from './shared';

/** Pegel: Ist B lauter oder leiser als A? Karten `level:<dB>` von 6 bis 1 dB. */
export const LEVEL_STEPS = [6, 4, 3, 2, 1] as const;
export type LevelStep = (typeof LEVEL_STEPS)[number];
export type LevelAnswer = 'louder' | 'quieter';
export const LEVEL_ANSWERS: readonly LevelAnswer[] = ['quieter', 'louder'];

export function levelItem(db: LevelStep): ItemKey {
  return `level:${String(db)}`;
}

export function parseLevelItem(item: ItemKey): LevelStep | null {
  const [kind, value] = item.split(':');
  if (kind !== 'level') return null;
  const db = Number(value);
  return (LEVEL_STEPS as readonly number[]).includes(db) ? (db as LevelStep) : null;
}

function requireStep(item: ItemKey): LevelStep {
  const db = parseLevelItem(item);
  if (db === null) throw new Error(`Keine Pegel-Karte: ${item}`);
  return db;
}

export function isLevelAnswer(value: unknown): value is LevelAnswer {
  return value === 'louder' || value === 'quieter';
}

export const engLevel: ExerciseLogic<EngQuestion, LevelAnswer> = {
  id: 'eng.level',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => LEVEL_STEPS.map(levelItem),
  isItem: (item) => parseLevelItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const db = requireStep(item);
    const voice = pickVoice(config, rng);
    const answer: LevelAnswer = rng.chance(0.5) ? 'louder' : 'quieter';
    const source = pickSource(rng, config, 'mixed');
    const task = onSide(source, 'b', [{ type: 'gain', db: answer === 'louder' ? db : -db }], false);
    return { item, voice, task, answer };
  },

  example(item, params) {
    const db = requireStep(item);
    const task = onSide(exampleSource('loop', params), 'b', [{ type: 'gain', db }], false);
    return { item, voice: 'piano', task, answer: 'louder' };
  },

  choices: () => [...LEVEL_ANSWERS],
  solution: (q) => q.answer as LevelAnswer,
  evaluate: (q, answer) => evaluateAnswer(q, answer, () => false),
  playback: engPlayback,
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseLevelItem(a);
    const y = parseLevelItem(b);
    if (x === null || y === null) return 0;
    return 1 - Math.abs(x - y) / 5;
  },

  rtThresholdMs: () => ENG_RT_MS,
};
