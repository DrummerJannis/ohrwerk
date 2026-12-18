import type { AbSide, AbSource, EffectSpec } from '@/audio/effects';
import { createRng, type Rng } from '@/generators/rng';
import { pickItem, pickVoice } from '../shared';
import type { ExerciseLogic, ItemKey } from '../types';
import { mixLoop } from './loop';
import { ENG_RT_MS, engPlayback, evaluateAnswer, task, type EngQuestion } from './shared';

/**
 * Hall, immer als Vergleich zweier Seiten (lautheitsangeglichen):
 * - `reverb:which`: Wo liegt Hall, A oder B? Die andere Seite ist trocken.
 * - `reverb:amount`: Wo ist mehr Hall? Gleiche Nachhallzeit, anderer Anteil.
 * - `reverb:length`: Wo klingt der Hall länger nach? Gleicher Anteil, andere Nachhallzeit.
 * Quelle ist ein luftiger Loop mit kurzen Akkorden, damit die Hallfahne in den Pausen klingt.
 */
export const REVERB_KINDS = ['which', 'amount', 'length'] as const;
export type ReverbKind = (typeof REVERB_KINDS)[number];

/** Die Seite mit „mehr“ (Hall überhaupt, mehr Anteil, längere Fahne) und die andere. */
export const REVERB_SETTINGS: Record<ReverbKind, { more: EffectSpec[]; less: EffectSpec[] }> = {
  which: { more: [{ type: 'reverb', mix: 0.3, seconds: 1.8 }], less: [] },
  amount: {
    more: [{ type: 'reverb', mix: 0.45, seconds: 2 }],
    less: [{ type: 'reverb', mix: 0.12, seconds: 2 }],
  },
  length: {
    more: [{ type: 'reverb', mix: 0.35, seconds: 3.2 }],
    less: [{ type: 'reverb', mix: 0.35, seconds: 0.7 }],
  },
};

export function reverbItem(kind: ReverbKind): ItemKey {
  return `reverb:${kind}`;
}

export function parseReverbItem(item: ItemKey): ReverbKind | null {
  const [kind, value] = item.split(':');
  if (kind !== 'reverb') return null;
  return (REVERB_KINDS as readonly string[]).includes(value ?? '') ? (value as ReverbKind) : null;
}

function requireKind(item: ItemKey): ReverbKind {
  const kind = parseReverbItem(item);
  if (!kind) throw new Error(`Keine Hall-Karte: ${item}`);
  return kind;
}

function sparseSource(rng: Rng): AbSource {
  const loop = mixLoop(rng, { sparse: true });
  return { kind: 'loop', music: loop.music, tempo: loop.tempo };
}

function reverbQuestion(item: ItemKey, source: AbSource, side: AbSide): EngQuestion['task'] {
  const { more, less } = REVERB_SETTINGS[requireKind(item)];
  return side === 'a' ? task(source, more, less, true) : task(source, less, more, true);
}

export const engReverb: ExerciseLogic<EngQuestion, AbSide> = {
  id: 'eng.reverb',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => REVERB_KINDS.map(reverbItem),
  isItem: (item) => parseReverbItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const voice = pickVoice(config, rng);
    const side: AbSide = rng.chance(0.5) ? 'a' : 'b';
    return { item, voice, task: reverbQuestion(item, sparseSource(rng), side), answer: side };
  },

  example(item) {
    const source = sparseSource(createRng(1));
    return { item, voice: 'piano', task: reverbQuestion(item, source, 'b'), answer: 'b' };
  },

  choices: () => ['a', 'b'],
  solution: (q) => q.answer as AbSide,
  evaluate: (q, answer) => evaluateAnswer(q, answer, () => false),
  playback: engPlayback,
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseReverbItem(a);
    const y = parseReverbItem(b);
    if (!x || !y) return 0;
    return x === y ? 1 : 0.5;
  },

  rtThresholdMs: () => ENG_RT_MS,
};
