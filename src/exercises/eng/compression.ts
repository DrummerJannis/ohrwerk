import type { AbSide, EffectSpec } from '@/audio/effects';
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

/**
 * Kompression: Welche Seite ist komprimiert? Beide Seiten sind lautheitsangeglichen,
 * damit nur Dynamik und Anschläge den Unterschied verraten. Karten `comp:<strong|medium|light>`.
 */
export const COMP_LEVELS = ['strong', 'medium', 'light'] as const;
export type CompLevel = (typeof COMP_LEVELS)[number];

export const COMP_SETTINGS: Record<CompLevel, EffectSpec> = {
  strong: { type: 'compress', threshold: -36, ratio: 10, knee: 3, attack: 0.002, release: 0.1 },
  medium: { type: 'compress', threshold: -28, ratio: 4, knee: 6, attack: 0.005, release: 0.15 },
  light: { type: 'compress', threshold: -22, ratio: 2.5, knee: 6, attack: 0.01, release: 0.2 },
};

export function compItem(level: CompLevel): ItemKey {
  return `comp:${level}`;
}

export function parseCompItem(item: ItemKey): CompLevel | null {
  const [kind, value] = item.split(':');
  if (kind !== 'comp') return null;
  return (COMP_LEVELS as readonly string[]).includes(value ?? '') ? (value as CompLevel) : null;
}

function requireLevel(item: ItemKey): CompLevel {
  const level = parseCompItem(item);
  if (!level) throw new Error(`Keine Kompressions-Karte: ${item}`);
  return level;
}

export const engCompression: ExerciseLogic<EngQuestion, AbSide> = {
  id: 'eng.compression',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => COMP_LEVELS.map(compItem),
  isItem: (item) => parseCompItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const effect = COMP_SETTINGS[requireLevel(item)];
    const voice = pickVoice(config, rng);
    const side: AbSide = rng.chance(0.5) ? 'a' : 'b';
    const task = onSide(pickSource(rng, config, 'loop'), side, [effect], true);
    return { item, voice, task, answer: side };
  },

  example(item, params) {
    const effect = COMP_SETTINGS[requireLevel(item)];
    const task = onSide(exampleSource('loop', params), 'b', [effect], true);
    return { item, voice: 'piano', task, answer: 'b' };
  },

  choices: () => ['a', 'b'],
  solution: (q) => q.answer as AbSide,
  evaluate: (q, answer) => evaluateAnswer(q, answer, () => false),
  playback: engPlayback,
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseCompItem(a);
    const y = parseCompItem(b);
    if (!x || !y) return 0;
    return 1 - Math.abs(COMP_LEVELS.indexOf(x) - COMP_LEVELS.indexOf(y)) / 3;
  },

  rtThresholdMs: () => ENG_RT_MS,
};
