import { OCTAVE_Q, type AbSide, type AbTask, type EffectSpec } from '@/audio/effects';
import type { Rng } from '@/generators/rng';
import { pickItem, pickVoice, unique } from '../shared';
import type { ExerciseLogic, ItemKey } from '../types';
import { COMP_SETTINGS } from './compression';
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
 * Verzerrung und Mix (D-110):
 * - `dist:<strong|medium|light>`: Welche Seite ist verzerrt? Lautheitsangeglichen.
 * - `fx:<effekt>`: Was wurde auf B verändert? A ist unbearbeitet, B hat genau einen Effekt.
 */
export const DIST_LEVELS = ['strong', 'medium', 'light'] as const;
export type DistLevel = (typeof DIST_LEVELS)[number];
export const FX_KINDS = ['eq', 'level', 'pan', 'reverb', 'compression', 'distortion'] as const;
export type FxKind = (typeof FX_KINDS)[number];

export const DIST_DRIVE: Record<DistLevel, number> = { strong: 12, medium: 5, light: 2.5 };

export type DistortionKey = { family: 'dist'; level: DistLevel } | { family: 'fx'; fx: FxKind };

export function distItem(level: DistLevel): ItemKey {
  return `dist:${level}`;
}

export function fxItem(fx: FxKind): ItemKey {
  return `fx:${fx}`;
}

export function parseDistortionItem(item: ItemKey): DistortionKey | null {
  const [kind, value = ''] = item.split(':');
  if (kind === 'dist' && (DIST_LEVELS as readonly string[]).includes(value)) {
    return { family: 'dist', level: value as DistLevel };
  }
  if (kind === 'fx' && (FX_KINDS as readonly string[]).includes(value)) {
    return { family: 'fx', fx: value as FxKind };
  }
  return null;
}

export function parseFxItem(item: ItemKey): FxKind | null {
  const key = parseDistortionItem(item);
  return key?.family === 'fx' ? key.fx : null;
}

function requireKey(item: ItemKey): DistortionKey {
  const key = parseDistortionItem(item);
  if (!key) throw new Error(`Keine Verzerrungs- oder Mix-Karte: ${item}`);
  return key;
}

function distEffect(level: DistLevel): EffectSpec {
  return { type: 'distort', drive: DIST_DRIVE[level], mix: 1 };
}

const FX_EQ_BANDS = [250, 500, 1000, 2000, 4000] as const;

/** Der eine Effekt auf B; Lautheitsausgleich außer bei Pegel und Panorama. */
function fxEffect(fx: FxKind, rng: Rng | null): { effect: EffectSpec; match: boolean } {
  // Beispiele (ohne Zufall): lauter und rechts.
  const sign = rng?.chance(0.5) ? -1 : 1;
  switch (fx) {
    case 'eq': {
      const freq = rng ? rng.pick(FX_EQ_BANDS) : 1000;
      return { effect: { type: 'eq', freq, gainDb: 10, q: OCTAVE_Q }, match: true };
    }
    case 'level':
      return { effect: { type: 'gain', db: 4 * sign }, match: false };
    case 'pan':
      return { effect: { type: 'pan', pan: 0.8 * sign }, match: false };
    case 'reverb':
      return { effect: { type: 'reverb', mix: 0.35, seconds: 2 }, match: true };
    case 'compression':
      return { effect: COMP_SETTINGS.strong, match: true };
    case 'distortion':
      return { effect: distEffect('medium'), match: true };
  }
}

function fxTask(source: AbTask['source'], fx: FxKind, rng: Rng | null): AbTask {
  const { effect, match } = fxEffect(fx, rng);
  return onSide(source, 'b', [effect], match);
}

export const engDistortion: ExerciseLogic<EngQuestion, string> = {
  id: 'eng.distortion',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => [...DIST_LEVELS.map(distItem), ...FX_KINDS.map(fxItem)],
  isItem: (item) => parseDistortionItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const key = requireKey(item);
    const voice = pickVoice(config, rng);
    const source = pickSource(rng, config, 'loop');
    if (key.family === 'fx') {
      return { item, voice, task: fxTask(source, key.fx, rng), answer: item };
    }
    const side: AbSide = rng.chance(0.5) ? 'a' : 'b';
    const task = onSide(source, side, [distEffect(key.level)], true);
    return { item, voice, task, answer: side };
  },

  example(item, params) {
    const key = requireKey(item);
    const source = exampleSource('loop', params);
    if (key.family === 'fx')
      return { item, voice: 'piano', task: fxTask(source, key.fx, null), answer: item };
    const task = onSide(source, 'b', [distEffect(key.level)], true);
    return { item, voice: 'piano', task, answer: 'b' };
  },

  /** Verzerrung: A oder B. Mix: die erlaubten Effekte in fester Reihenfolge. */
  choices(config, q) {
    if (requireKey(q.item).family === 'dist') return ['a', 'b'];
    const pool = new Set(unique([...(config.answerItems ?? config.items), q.item]));
    return FX_KINDS.map(fxItem).filter((item) => pool.has(item));
  },

  solution: (q) => q.answer,
  evaluate: (q, answer) => evaluateAnswer(q, answer, (item) => parseFxItem(item) !== null),
  playback: engPlayback,
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseDistortionItem(a);
    const y = parseDistortionItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.family === 'dist' && y.family === 'dist') {
      return 1 - Math.abs(DIST_LEVELS.indexOf(x.level) - DIST_LEVELS.indexOf(y.level)) / 3;
    }
    // Verzerrung und Kompression verwechselt man am ehesten (beide verdichten).
    const pair = [a, b].sort().join('|');
    if (pair === 'fx:compression|fx:distortion') return 0.6;
    return x.family === y.family ? 0.3 : 0.2;
  },

  rtThresholdMs: (q) => ENG_RT_MS + (requireKey(q.item).family === 'fx' ? 2000 : 0),
};
