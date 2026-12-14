import { progressionMusical } from '@/audio/plan';
import { tokenChord } from '@/generators/progression';
import { createRng, type Rng } from '@/generators/rng';
import { voiceChords } from '@/generators/voice-leading';
import { keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { midiOf, nearestNote, parsePitchClass, transpose } from '@/theory/pitch';
import type { ContextChord, KeyContext } from '../degrees/context';
import { keyOf } from '../degrees/context';
import { pickItem, pickVoice, unique } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { HARMONY_MODES, answerRng, exampleKey, isMode, toContextChords } from './items';

export const MODULATION_TARGETS = [
  'dominant',
  'subdominant',
  'relative',
  'supertonic',
  'mediant',
  'parallel',
] as const;
export type ModulationTarget = (typeof MODULATION_TARGETS)[number];

interface ModulationDef {
  /** Grundton der Zieltonart über dem alten Grundton. */
  interval: string;
  mode: Mode;
  /**
   * Fortsetzungen in der Zieltonart: zuerst der Umdeutungsakkord (in beiden Tonarten
   * zu Hause, bei der Variante eine Moll-Eintrübung), dann die Kadenz.
   */
  continuations: readonly (readonly string[])[];
  /** Kurzzeichen der Zieltonart, bezogen auf die Ausgangstonart. */
  roman: string;
  functions: string;
}

export const MODULATIONS: Record<Mode, Partial<Record<ModulationTarget, ModulationDef>>> = {
  major: {
    dominant: {
      interval: '5P',
      mode: 'major',
      continuations: [
        ['ii', 'V7', 'I'],
        ['ii', 'I.2', 'V7', 'I'],
        ['vi', 'ii', 'V7', 'I'],
      ],
      roman: 'V',
      functions: 'D',
    },
    subdominant: {
      interval: '4P',
      mode: 'major',
      continuations: [
        ['vi', 'ii', 'V7', 'I'],
        ['vi', 'IV', 'V7', 'I'],
        ['iii', 'vi', 'ii', 'V7', 'I'],
      ],
      roman: 'IV',
      functions: 'S',
    },
    relative: {
      interval: '6M',
      mode: 'minor',
      continuations: [
        ['iv', 'V7', 'i'],
        ['iv', 'i.2', 'V7', 'i'],
        ['VI', 'iv', 'V7', 'i'],
      ],
      roman: 'vi',
      functions: 'Tp',
    },
    supertonic: {
      interval: '2M',
      mode: 'minor',
      continuations: [
        ['III', 'iv', 'V7', 'i'],
        ['III', 'ii0.1', 'V7', 'i'],
      ],
      roman: 'ii',
      functions: 'Sp',
    },
    mediant: {
      interval: '3M',
      mode: 'minor',
      continuations: [
        ['iv', 'V7', 'i'],
        ['III', 'iv', 'V7', 'i'],
      ],
      roman: 'iii',
      functions: 'Dp',
    },
    parallel: {
      interval: '1P',
      mode: 'minor',
      continuations: [
        ['iv', 'V7', 'i'],
        ['VI', 'iv', 'V7', 'i'],
        ['iv', 'i.2', 'V7', 'i'],
      ],
      roman: 'i',
      functions: 't',
    },
  },
  minor: {
    relative: {
      interval: '3m',
      mode: 'major',
      continuations: [
        ['ii', 'V7', 'I'],
        ['IV', 'ii', 'V7', 'I'],
        ['IV', 'I.2', 'V7', 'I'],
      ],
      roman: 'III',
      functions: 'tP',
    },
    dominant: {
      interval: '5P',
      mode: 'minor',
      continuations: [
        ['VI', 'iv', 'V7', 'i'],
        ['III', 'iv', 'V7', 'i'],
        ['VI', 'V7', 'i'],
      ],
      roman: 'v',
      functions: 'd',
    },
    subdominant: {
      interval: '4P',
      mode: 'minor',
      continuations: [
        ['III', 'iv', 'V7', 'i'],
        ['VII', 'III', 'iv', 'V7', 'i'],
      ],
      roman: 'iv',
      functions: 's',
    },
  },
};

/** Ausgangstonart festigen, bevor es weitergeht. */
const ESTABLISH: Record<Mode, readonly (readonly string[])[]> = {
  major: [
    ['I', 'IV', 'V7', 'I'],
    ['I', 'ii', 'V7', 'I'],
    ['I', 'vi', 'IV', 'V', 'I'],
  ],
  minor: [
    ['i', 'iv', 'V7', 'i'],
    ['i', 'VI', 'iv', 'V', 'i'],
  ],
};

export function modulationTargets(mode: Mode): ModulationTarget[] {
  return MODULATION_TARGETS.filter((t) => MODULATIONS[mode][t] !== undefined);
}

export function modulationDef(mode: Mode, target: ModulationTarget): ModulationDef {
  const def = MODULATIONS[mode][target];
  if (!def) throw new Error(`Keine Modulation ${target} aus ${mode}`);
  return def;
}

function isTarget(value: unknown): value is ModulationTarget {
  return typeof value === 'string' && (MODULATION_TARGETS as readonly string[]).includes(value);
}

/** Karte: `hmod:major:dominant`. */
export function modulationItem(mode: Mode, target: ModulationTarget): ItemKey {
  return `hmod:${mode}:${target}`;
}

export function parseModulationItem(
  item: ItemKey,
): { mode: Mode; target: ModulationTarget } | null {
  const [kind, mode, target, rest] = item.split(':');
  if (kind !== 'hmod' || rest !== undefined || !isMode(mode) || !isTarget(target)) return null;
  return MODULATIONS[mode][target] ? { mode, target } : null;
}

function requireItem(item: ItemKey): { mode: Mode; target: ModulationTarget } {
  const parsed = parseModulationItem(item);
  if (!parsed) throw new Error(`Keine Modulations-Karte: ${item}`);
  return parsed;
}

/** Zieltonart einer Modulation. */
export function targetKey(from: KeyRef, target: ModulationTarget): KeyRef {
  const def = modulationDef(from.mode, target);
  return { tonic: parsePitchClass(transpose(from.tonic, def.interval)).pc, mode: def.mode };
}

export interface ModulationQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  target: ModulationTarget;
  /** Bausteine der Ausgangstonart, dann die der Zieltonart (ab `pivot`). */
  tokens: string[];
  pivot: number;
  to: KeyRef;
  chords: ContextChord[];
}

const beats = (i: number, n: number) => (i === n - 1 ? 3 : 1.5);

function build(rng: Rng, key: KeyContext, target: ModulationTarget) {
  const from = keyOf(key);
  const to = targetKey(from, target);
  const first = rng.pick(ESTABLISH[from.mode]);
  const second = rng.pick(modulationDef(from.mode, target).continuations);
  const chords = [
    ...first.map((t) => tokenChord(from, t)),
    ...second.map((t) => tokenChord(to, t)),
  ];
  const voiced = voiceChords(rng, chords, {
    center: midiOf(key.tonic) + 7,
    style: 'classic',
    beats,
    label: `Modulation ${target} aus ${from.tonic}`,
  });
  return {
    tokens: [...first, ...second],
    pivot: first.length,
    to,
    chords: toContextChords(voiced),
  };
}

/** Ausgangstonart mit höchstens vier Vorzeichen, damit auch die Zieltonart lesbar bleibt. */
function pickKey(rng: Rng, mode: Mode): KeyContext {
  const key = rng.pick(keysUpTo(4, mode));
  return {
    context: mode,
    frame: 'cadence',
    tonic: nearestNote(parsePitchClass(key.tonic).pc, 60.5),
    cadence: null,
  };
}

/** Modulation: Wohin führt die Folge – zur Dominante, Subdominante, Parallele …? */
export const harmonyModulation: ExerciseLogic<ModulationQuestion, ModulationTarget> = {
  id: 'harmony.modulation',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () =>
    HARMONY_MODES.flatMap((mode) => modulationTargets(mode).map((t) => modulationItem(mode, t))),
  isItem: (item) => parseModulationItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { mode, target } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = pickKey(rng, mode);
    return { item, voice, ...key, mode, target, ...build(rng, key, target) };
  },

  example(item) {
    const { mode, target } = requireItem(item);
    const key = exampleKey(mode);
    return { item, voice: 'piano', ...key, mode, target, ...build(createRng(5), key, target) };
  },

  choices(config, q) {
    const pool = unique(
      (config.answerItems ?? config.items)
        .map(parseModulationItem)
        .filter((p): p is { mode: Mode; target: ModulationTarget } => p?.mode === q.mode)
        .map((p) => p.target),
    );
    const all = modulationTargets(q.mode);
    return all.filter((t) => (pool.length >= 2 ? pool : all).includes(t));
  },

  solution: (q) => q.target,

  evaluate(q, answer) {
    const correct = answer === q.target;
    return {
      correct,
      score: correct ? 1 : 0,
      confusion: { expected: q.item, given: modulationItem(q.mode, answer) },
    };
  },

  playback(q) {
    return { main: progressionMusical(q.chords), canArpeggiate: false, tempo: 92 };
  },

  answerPlayback(q, answer) {
    if (!isTarget(answer) || !MODULATIONS[q.mode][answer]) return null;
    return progressionMusical(build(answerRng(), q, answer).chords);
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseModulationItem(a);
    const y = parseModulationItem(b);
    if (!x || !y) return 0;
    if (x.mode !== y.mode) return 0.1;
    // Ziel im selben Tongeschlecht verwechselt man leichter.
    return modulationDef(x.mode, x.target).mode === modulationDef(y.mode, y.target).mode
      ? 0.7
      : 0.4;
  },

  rtThresholdMs: (q) => 1500 + 400 * q.tokens.length,
};
