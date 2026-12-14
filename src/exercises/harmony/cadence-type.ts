import { progressionMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import type { Mode } from '@/theory/keys';
import { pickItem, pickVoice, unique } from '../shared';
import type { ContextChord, KeyContext } from '../degrees/context';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import {
  CADENCE_TYPES,
  HARMONY_MODES,
  answerRng,
  cadenceTypeItem,
  exampleKey,
  parseCadenceTypeItem,
  pickHarmonyKey,
  toContextChords,
  voiceInKey,
  type CadenceType,
} from './items';

export interface CadenceTypeQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  type: CadenceType;
  tokens: string[];
  chords: ContextChord[];
}

/**
 * Vier Akkorde, die sich nur im Schluss unterscheiden. Die ersten beiden Akkorde
 * stammen für alle Schlussarten aus ähnlichen Vorräten, damit nur das Ende zählt.
 */
const PHRASES: Record<Mode, Record<CadenceType, readonly (readonly string[])[]>> = {
  major: {
    authentic: [['IV', 'ii.1', 'ii', 'vi'], ['V', 'V7'], ['I']],
    half: [['vi', 'iii', 'IV'], ['IV', 'ii.1', 'ii'], ['V']],
    plagal: [['vi', 'iii', 'V'], ['IV'], ['I']],
    deceptive: [['IV', 'ii.1', 'ii'], ['V', 'V7'], ['vi']],
  },
  minor: {
    authentic: [['iv', 'ii0.1', 'VI'], ['V', 'V7'], ['i']],
    half: [['VI', 'III'], ['iv', 'ii0.1'], ['V']],
    plagal: [['VI', 'III', 'V'], ['iv'], ['i']],
    deceptive: [['iv', 'ii0.1'], ['V', 'V7'], ['VI']],
  },
};

const TONIC: Record<Mode, string> = { major: 'I', minor: 'i' };

/** Vier Akkorde: Tonika, dann drei Akkorde nach dem Muster der Schlussart. */
export function cadencePhrase(rng: Rng, mode: Mode, type: CadenceType): string[] {
  for (let attempt = 0; attempt < 20; attempt++) {
    const tokens = [TONIC[mode], ...PHRASES[mode][type].map((options) => rng.pick(options))];
    // Kein Akkord zweimal hintereinander.
    if (tokens.every((t, i) => i === 0 || tokens[i - 1] !== t)) return tokens;
  }
  throw new Error(`Keine Phrase für ${type} (${mode})`);
}

function requireItem(item: ItemKey): { mode: Mode; type: CadenceType } {
  const parsed = parseCadenceTypeItem(item);
  if (!parsed) throw new Error(`Keine Schluss-Karte: ${item}`);
  return parsed;
}

const beats = (i: number, n: number) => (i === n - 1 ? 3 : 1.5);

function build(rng: Rng, key: KeyContext, mode: Mode, type: CadenceType) {
  const tokens = cadencePhrase(rng, mode, type);
  return { tokens, chords: toContextChords(voiceInKey(rng, key, tokens, 'classic', beats)) };
}

/** Schlussarten: Ganzschluss, Halbschluss, Plagalschluss, Trugschluss. */
export const harmonyCadenceType: ExerciseLogic<CadenceTypeQuestion, CadenceType> = {
  id: 'harmony.cadenceType',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => HARMONY_MODES.flatMap((m) => CADENCE_TYPES.map((t) => cadenceTypeItem(m, t))),
  isItem: (item) => parseCadenceTypeItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { mode, type } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = pickHarmonyKey(rng, mode);
    return { item, voice, ...key, mode, type, ...build(rng, key, mode, type) };
  },

  example(item) {
    const { mode, type } = requireItem(item);
    const key = exampleKey(mode);
    const rng = createRng(5);
    return { item, voice: 'piano', ...key, mode, type, ...build(rng, key, mode, type) };
  },

  choices(config, q) {
    const types = unique(
      (config.answerItems ?? config.items)
        .map(parseCadenceTypeItem)
        .filter((p): p is { mode: Mode; type: CadenceType } => p !== null && p.mode === q.mode)
        .map((p) => p.type),
    );
    const pool = types.length >= 2 ? types : [...CADENCE_TYPES];
    return CADENCE_TYPES.filter((t) => pool.includes(t));
  },

  solution: (q) => q.type,

  evaluate(q, answer) {
    const correct = answer === q.type;
    return {
      correct,
      score: correct ? 1 : 0,
      confusion: { expected: q.item, given: cadenceTypeItem(q.mode, answer) },
    };
  },

  playback(q) {
    return { main: progressionMusical(q.chords), canArpeggiate: false, tempo: 84 };
  },

  answerPlayback(q, answer) {
    if (!(CADENCE_TYPES as readonly string[]).includes(answer)) return null;
    const { chords } = build(answerRng(), q, q.mode, answer);
    return progressionMusical(chords);
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseCadenceTypeItem(a);
    const y = parseCadenceTypeItem(b);
    if (!x || !y) return 0;
    // Jede Schlussart wird am häufigsten mit dem Ganzschluss verwechselt.
    const close: Record<CadenceType, CadenceType[]> = {
      authentic: ['deceptive', 'half', 'plagal'],
      half: ['authentic'],
      plagal: ['authentic'],
      deceptive: ['authentic'],
    };
    const base = close[x.type].includes(y.type) ? 0.7 : 0.4;
    return x.mode === y.mode ? base : base * 0.3;
  },

  rtThresholdMs: () => 3000,
};
