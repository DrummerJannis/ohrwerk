import { progressionMusical } from '@/audio/plan';
import {
  PROGRESSION_TEMPLATES,
  isTemplateId,
  progressionTemplate,
  type ProgressionTemplateId,
} from '@/generators/progression';
import { createRng, type Rng } from '@/generators/rng';
import type { Mode } from '@/theory/keys';
import type { ContextChord, KeyContext } from '../degrees/context';
import { pickItem, pickVoice, unique } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import {
  answerRng,
  exampleKey,
  parseProgressionItem,
  pickHarmonyKey,
  progressionItem,
  toContextChords,
  voiceInKey,
} from './items';

export interface ProgressionQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  template: ProgressionTemplateId;
  chords: ContextChord[];
}

function requireItem(item: ItemKey): ProgressionTemplateId {
  const parsed = parseProgressionItem(item);
  if (!parsed) throw new Error(`Keine Folgen-Karte: ${item}`);
  return parsed;
}

function build(rng: Rng, key: KeyContext, id: ProgressionTemplateId): ContextChord[] {
  const template = progressionTemplate(id);
  return toContextChords(
    voiceInKey(rng, key, template.tokens, template.style, () => template.beats),
  );
}

/** Akkordfolgen erkennen: Pop-Folgen, Moll-Folgen, Blues, ii–V–I. */
export const harmonyProgression: ExerciseLogic<ProgressionQuestion, ProgressionTemplateId> = {
  id: 'harmony.progression',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => PROGRESSION_TEMPLATES.map((t) => progressionItem(t.id)),
  isItem: (item) => parseProgressionItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const template = requireItem(item);
    const voice = pickVoice(config, rng);
    const { mode } = progressionTemplate(template);
    const key = pickHarmonyKey(rng, mode);
    return { item, voice, ...key, mode, template, chords: build(rng, key, template) };
  },

  example(item) {
    const template = requireItem(item);
    const { mode } = progressionTemplate(template);
    const key = exampleKey(mode);
    return {
      item,
      voice: 'piano',
      ...key,
      mode,
      template,
      chords: build(createRng(5), key, template),
    };
  },

  choices(config) {
    const ids = unique(
      (config.answerItems ?? config.items)
        .map(parseProgressionItem)
        .filter((p): p is ProgressionTemplateId => p !== null),
    );
    const order = PROGRESSION_TEMPLATES.map((t) => t.id);
    return ids.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  },

  solution: (q) => q.template,

  evaluate(q, answer) {
    const correct = answer === q.template;
    return {
      correct,
      score: correct ? 1 : 0,
      confusion: { expected: q.item, given: progressionItem(answer) },
    };
  },

  playback(q) {
    return {
      main: progressionMusical(q.chords),
      canArpeggiate: false,
      tempo: progressionTemplate(q.template).tempo,
    };
  },

  answerPlayback(q, answer) {
    if (typeof answer !== 'string' || !isTemplateId(answer)) return null;
    const template = progressionTemplate(answer);
    // Andere Tongeschlechter in der gleichnamigen Tonart.
    const key: KeyContext = { ...q, context: template.mode };
    return progressionMusical(build(answerRng(), key, answer));
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseProgressionItem(a);
    const y = parseProgressionItem(b);
    if (!x || !y) return 0;
    const tx = progressionTemplate(x);
    const ty = progressionTemplate(y);
    if (tx.mode !== ty.mode) return 0.1;
    const n = Math.max(tx.tokens.length, ty.tokens.length);
    const same = tx.tokens.filter((t, i) => ty.tokens[i] === t).length;
    const shared = new Set(tx.tokens.filter((t) => ty.tokens.includes(t))).size;
    const all = new Set([...tx.tokens, ...ty.tokens]).size;
    return Math.min(0.95, 0.5 * (same / n) + 0.5 * (shared / all));
  },

  rtThresholdMs: (q) => 1500 + 400 * progressionTemplate(q.template).tokens.length,
};
