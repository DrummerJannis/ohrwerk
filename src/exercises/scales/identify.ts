import { toneMusical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { midiOf, transpose, type NoteName } from '@/theory/pitch';
import { isScaleId, melodicMinorDescending, scaleNotes, type ScaleId } from '@/theory/scales';
import { pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  ALL_SCALES,
  midis,
  placeTonic,
  scaleMusical,
  scaleRanges,
  scaleSimilarity,
  sortScales,
} from './items';

/** Karte „Tonleiter erkennen“, z. B. `scale:mollHarmonisch`. */
export function scaleItem(id: ScaleId): ItemKey {
  return `scale:${id}`;
}

export function scaleItems(ids: readonly ScaleId[]): ItemKey[] {
  return ids.map(scaleItem);
}

export function parseScaleItem(item: ItemKey): ScaleId | null {
  const [kind, id, rest] = item.split(':');
  if (kind !== 'scale' || id === undefined || rest !== undefined) return null;
  return isScaleId(id) ? id : null;
}

/** Richtung: aufwärts, abwärts oder hin und zurück. */
export type ScaleDirection = 'up' | 'down' | 'both';

export interface ScaleQuestion extends BaseQuestion {
  scale: ScaleId;
  tonic: NoteName;
  direction: ScaleDirection;
  pitches: number[];
}

/**
 * Töne einer Tonleiter in Spielreihenfolge. Melodisches Moll abwärts klingt wie natürliches
 * Moll; deshalb wird es nie nur abwärts gespielt, sondern dann hin und zurück.
 */
export function scaleRun(tonic: NoteName, id: ScaleId, direction: ScaleDirection): number[] {
  const up = midis(scaleNotes(tonic, id));
  if (direction === 'up') return up;
  const top = transpose(tonic, '8P');
  const down = id === 'mollMelodisch' ? midis(melodicMinorDescending(tonic)) : [...up].reverse();
  if (direction === 'down' && id !== 'mollMelodisch') return down;
  // Hin und zurück: der Oktavton nur einmal.
  return [...up, ...down.filter((p, i) => !(i === 0 && p === midiOf(top)))];
}

function pickDirection(config: ExerciseConfig, rng: Rng): ScaleDirection {
  const value = stringParam(config, 'direction', 'up');
  if (value === 'random') return rng.pick(['up', 'down'] as const);
  return value === 'down' || value === 'both' ? value : 'up';
}

function requireScale(item: ItemKey): ScaleId {
  const id = parseScaleItem(item);
  if (id === null) throw new Error(`Keine Tonleiter-Karte: ${item}`);
  return id;
}

/**
 * Tonleiter erkennen: von Dur und Moll bis zu Jazz-Skalen.
 * Parameter `direction`: 'up' (Standard), 'down', 'both' oder 'random' (auf- oder abwärts).
 */
export const scaleIdentify: ExerciseLogic<ScaleQuestion, ScaleId> = {
  id: 'scale.identify',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => scaleItems(ALL_SCALES),
  isItem: (item) => parseScaleItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const scale = requireScale(item);
    const voice = pickVoice(config, rng);
    const direction = pickDirection(config, rng);
    const tonic = placeTonic(rng, scaleRanges(config.register, voice), { above: 12 });
    return { item, voice, scale, tonic, direction, pitches: scaleRun(tonic, scale, direction) };
  },

  example(item) {
    const scale = requireScale(item);
    const direction: ScaleDirection = scale === 'mollMelodisch' ? 'both' : 'up';
    return {
      item,
      voice: 'piano',
      scale,
      tonic: 'C4',
      direction,
      pitches: scaleRun('C4', scale, direction),
    };
  },

  choices(config: ExerciseConfig) {
    const ids = (config.answerItems ?? config.items)
      .map(parseScaleItem)
      .filter((id): id is ScaleId => id !== null);
    return sortScales(ids);
  },

  solution: (q) => q.scale,

  evaluate(q, answer) {
    const correct = answer === q.scale;
    if (correct) return { correct, score: 1 };
    if (!isScaleId(answer)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: scaleItem(answer) } };
  },

  playback(q) {
    return {
      main: scaleMusical(q.pitches),
      reference: toneMusical(midiOf(q.tonic)),
      canArpeggiate: false,
      tempo: 100,
    };
  },

  answerPlayback(q, answer) {
    if (!isScaleId(answer)) return null;
    return scaleMusical(scaleRun(q.tonic, answer, q.direction));
  },

  similarity(a, b) {
    const x = parseScaleItem(a);
    const y = parseScaleItem(b);
    return x === null || y === null ? 0 : scaleSimilarity(x, y);
  },

  rtThresholdMs: () => 3500,
};
