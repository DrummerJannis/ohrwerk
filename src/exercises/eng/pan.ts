import { pickItem, pickVoice, unique } from '../shared';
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

/** Panorama: Wo steht B? A steht in der Mitte. Karten `pan:<l|hl|c|hr|r>`. */
export const PAN_POSITIONS = ['l', 'hl', 'c', 'hr', 'r'] as const;
export type PanPosition = (typeof PAN_POSITIONS)[number];

/** Stellung des Panoramareglers (−1 = ganz links). */
export const PAN_VALUES: Record<PanPosition, number> = {
  l: -0.8,
  hl: -0.4,
  c: 0,
  hr: 0.4,
  r: 0.8,
};

export function panItem(position: PanPosition): ItemKey {
  return `pan:${position}`;
}

export function parsePanItem(item: ItemKey): PanPosition | null {
  const [kind, value] = item.split(':');
  if (kind !== 'pan') return null;
  return (PAN_POSITIONS as readonly string[]).includes(value ?? '') ? (value as PanPosition) : null;
}

function requirePosition(item: ItemKey): PanPosition {
  const position = parsePanItem(item);
  if (!position) throw new Error(`Keine Panorama-Karte: ${item}`);
  return position;
}

function panTask(source: Parameters<typeof onSide>[0], position: PanPosition) {
  return onSide(source, 'b', [{ type: 'pan', pan: PAN_VALUES[position] }], false);
}

export const engPan: ExerciseLogic<EngQuestion, ItemKey> = {
  id: 'eng.pan',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => PAN_POSITIONS.map(panItem),
  isItem: (item) => parsePanItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const position = requirePosition(item);
    const voice = pickVoice(config, rng);
    const task = panTask(pickSource(rng, config, 'mixed'), position);
    return { item, voice, task, answer: item };
  },

  example(item, params) {
    const position = requirePosition(item);
    return {
      item,
      voice: 'piano',
      task: panTask(exampleSource('loop', params), position),
      answer: item,
    };
  },

  /** Stellungen von links nach rechts. */
  choices(config, q) {
    const pool = new Set(unique([...(config.answerItems ?? config.items), q.item]));
    return PAN_POSITIONS.map(panItem).filter((item) => pool.has(item));
  },

  solution: (q) => q.answer,
  evaluate: (q, answer) => evaluateAnswer(q, answer, (item) => parsePanItem(item) !== null),
  playback: engPlayback,
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parsePanItem(a);
    const y = parsePanItem(b);
    if (!x || !y) return 0;
    return 1 - Math.abs(PAN_VALUES[x] - PAN_VALUES[y]) / 1.6;
  },

  rtThresholdMs: () => ENG_RT_MS,
};
