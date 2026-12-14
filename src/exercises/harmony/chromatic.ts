import { progressionMusical } from '@/audio/plan';
import { canFollow, parseToken, tokenChord } from '@/generators/progression';
import { createRng, type Rng } from '@/generators/rng';
import type { VoicingStyle } from '@/generators/voice-leading';
import { chordPitchClasses } from '@/theory/chords';
import type { Mode } from '@/theory/keys';
import { chromaOf } from '@/theory/pitch';
import type { ContextChord, KeyContext } from '../degrees/context';
import { pickItem, pickVoice, unique } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import {
  HARMONY_MODES,
  answerRng,
  exampleKey,
  isMode,
  pickHarmonyKey,
  toContextChords,
  voiceInKey,
} from './items';

/**
 * Chromatische Akkorde in kurzen Phrasen. Jede Karte hat Phrasen, in denen der gefragte
 * Akkord an einer markierten Stelle (`*`) steht. Leitereigene Gegenstücke (ii zu V/V,
 * vi zu V⁷/ii, IV zu iv …) stehen in denselben Phrasen, damit nur der Akkord selbst zählt.
 */
interface ChromaticEntry {
  phrases: readonly (readonly string[])[];
  style?: VoicingStyle;
}

const PRE_DOMINANT = (x: string): string[][] => [
  ['I', `*${x}`, 'V', 'I'],
  ['I', 'vi', `*${x}`, 'V7', 'I'],
  ['I', `*${x}`, 'I.2', 'V7', 'I'],
];

const PRE_DOMINANT_MINOR = (x: string): string[][] => [
  ['i', `*${x}`, 'V', 'i'],
  ['i', 'VI', `*${x}`, 'V7', 'i'],
  ['i', `*${x}`, 'i.2', 'V7', 'i'],
];

const JAZZ = (x: string): string[][] => [
  ['ii7', `*${x}`, 'Imaj7'],
  ['Imaj7', 'vi7', 'ii7', `*${x}`, 'Imaj7'],
];

export const CHROMATIC_PHRASES: Record<Mode, Record<string, ChromaticEntry>> = {
  major: {
    IV: { phrases: PRE_DOMINANT('IV') },
    ii: { phrases: PRE_DOMINANT('ii') },
    'V/V': { phrases: PRE_DOMINANT('V/V') },
    'V7/V': { phrases: PRE_DOMINANT('V7/V') },
    vi: {
      phrases: [
        ['I', '*vi', 'ii', 'V7', 'I'],
        ['I', 'iii', '*vi', 'ii', 'V', 'I'],
      ],
    },
    'V7/ii': {
      phrases: [
        ['I', '*V7/ii', 'ii', 'V7', 'I'],
        ['I', 'iii', '*V7/ii', 'ii', 'V', 'I'],
      ],
    },
    'V7/iii': {
      phrases: [
        ['I', '*V7/iii', 'iii', 'vi', 'V7', 'I'],
        ['I', 'IV', '*V7/iii', 'iii', 'IV', 'V7', 'I'],
      ],
    },
    'V7/IV': {
      phrases: [
        ['I', '*V7/IV', 'IV', 'V', 'I'],
        ['I', 'vi', '*V7/IV', 'IV', 'V7', 'I'],
      ],
    },
    'V7/vi': {
      phrases: [
        ['I', '*V7/vi', 'vi', 'IV', 'V', 'I'],
        ['I', '*V7/vi', 'vi', 'ii', 'V7', 'I'],
      ],
    },
    iv: {
      phrases: [
        ['I', 'IV', '*iv', 'I'],
        ['I', '*iv', 'V7', 'I'],
        ['I', 'vi', '*iv', 'I'],
      ],
    },
    bVI: {
      phrases: [
        ['I', '*bVI', 'V7', 'I'],
        ['I', '*bVI', 'bVII', 'I'],
        ['I', 'IV', '*bVI', 'I'],
      ],
    },
    bVII: {
      phrases: [
        ['I', '*bVII', 'IV', 'I'],
        ['I', 'bVI', '*bVII', 'I'],
        ['I', 'vi', '*bVII', 'I'],
      ],
    },
    V7: { phrases: JAZZ('V7'), style: 'jazz' },
    subV7: { phrases: JAZZ('subV7'), style: 'jazz' },
    '#i07': {
      phrases: [
        ['I', '*#i07', 'ii', 'V7', 'I'],
        ['I', '*#i07', 'ii7', 'V7', 'I'],
      ],
    },
    '#ii07': {
      phrases: [
        ['I', 'ii', '*#ii07', 'I.1', 'V', 'I'],
        ['I', '*#ii07', 'iii', 'vi', 'V7', 'I'],
      ],
    },
  },
  minor: {
    iv: { phrases: PRE_DOMINANT_MINOR('iv') },
    'ii0.1': { phrases: PRE_DOMINANT_MINOR('ii0.1') },
    'bII.1': { phrases: PRE_DOMINANT_MINOR('bII.1') },
    It6: { phrases: PRE_DOMINANT_MINOR('It6') },
    'V7/V': { phrases: PRE_DOMINANT_MINOR('V7/V') },
  },
};

/** Karte: `hchrom:major:V7/ii`. */
export function chromaticItem(mode: Mode, token: string): ItemKey {
  return `hchrom:${mode}:${token}`;
}

export function parseChromaticItem(item: ItemKey): { mode: Mode; token: string } | null {
  const [kind, mode, token, rest] = item.split(':');
  if (kind !== 'hchrom' || rest !== undefined || !isMode(mode) || token === undefined) return null;
  return Object.hasOwn(CHROMATIC_PHRASES[mode], token) ? { mode, token } : null;
}

function requireItem(item: ItemKey): { mode: Mode; token: string } {
  const parsed = parseChromaticItem(item);
  if (!parsed) throw new Error(`Keine Chromatik-Karte: ${item}`);
  return parsed;
}

function entryOf(mode: Mode, token: string): ChromaticEntry {
  const entry = CHROMATIC_PHRASES[mode][token];
  if (!entry) throw new Error(`Keine Phrase für ${token} (${mode})`);
  return entry;
}

/** Phrase ohne Markierung und die Stelle des gefragten Akkords. */
export function chromaticPhrase(
  rng: Rng,
  mode: Mode,
  token: string,
): { tokens: string[]; target: number } {
  const raw = rng.pick(entryOf(mode, token).phrases);
  const target = raw.findIndex((t) => t.startsWith('*'));
  return { tokens: raw.map((t) => t.replace(/^\*/, '')), target };
}

export interface ChromaticQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  token: string;
  tokens: string[];
  /** Stelle des gefragten Akkords (ab 0). */
  target: number;
  chords: ContextChord[];
}

const beats = (i: number, n: number) => (i === n - 1 ? 3 : 1.5);

function voice(rng: Rng, key: KeyContext, mode: Mode, token: string, tokens: readonly string[]) {
  const style = entryOf(mode, token).style ?? 'classic';
  return toContextChords(voiceInKey(rng, key, tokens, style, beats));
}

function build(rng: Rng, key: KeyContext, mode: Mode, token: string) {
  const { tokens, target } = chromaticPhrase(rng, mode, token);
  return { tokens, target, chords: voice(rng, key, mode, token, tokens) };
}

/** Reihenfolge der Antwortknöpfe: wie in der Tabelle. */
function sortTokens(mode: Mode, tokens: readonly string[]): string[] {
  const order = Object.keys(CHROMATIC_PHRASES[mode]);
  return [...tokens].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/**
 * Chromatik: Welcher Akkord erklingt an der gefragten Stelle? Zwischendominanten,
 * Moll-Farben, Tritonus-Substitut, verminderte Durchgänge, Neapolitaner und
 * übermäßiger Sextakkord, jeweils neben ihren leitereigenen Gegenstücken.
 */
export const harmonyChromatic: ExerciseLogic<ChromaticQuestion, string> = {
  id: 'harmony.chromatic',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () =>
    HARMONY_MODES.flatMap((mode) =>
      Object.keys(CHROMATIC_PHRASES[mode]).map((t) => chromaticItem(mode, t)),
    ),
  isItem: (item) => parseChromaticItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { mode, token } = requireItem(item);
    const voiceId = pickVoice(config, rng);
    const key = pickHarmonyKey(rng, mode);
    return { item, voice: voiceId, ...key, mode, token, ...build(rng, key, mode, token) };
  },

  example(item) {
    const { mode, token } = requireItem(item);
    const key = exampleKey(mode);
    return { item, voice: 'piano', ...key, mode, token, ...build(createRng(5), key, mode, token) };
  },

  choices(config, q) {
    const pool = unique(
      (config.answerItems ?? config.items)
        .map(parseChromaticItem)
        .filter((p): p is { mode: Mode; token: string } => p !== null && p.mode === q.mode)
        .map((p) => p.token),
    );
    const fallback = Object.keys(CHROMATIC_PHRASES[q.mode]);
    return sortTokens(q.mode, pool.length >= 2 ? pool : fallback);
  },

  solution: (q) => q.token,

  evaluate(q, answer) {
    const correct = answer === q.token;
    return {
      correct,
      score: correct ? 1 : 0,
      confusion: { expected: q.item, given: chromaticItem(q.mode, answer) },
    };
  },

  playback(q) {
    return { main: progressionMusical(q.chords), canArpeggiate: false, tempo: 84 };
  },

  answerPlayback(q, answer) {
    if (typeof answer !== 'string' || !Object.hasOwn(CHROMATIC_PHRASES[q.mode], answer)) {
      return null;
    }
    // Wenn möglich dieselbe Phrase mit der gewählten Antwort an der Stelle, sonst ihre eigene.
    const swapped = q.tokens.map((t, i) => (i === q.target ? answer : t));
    const fits = swapped.every((t, i) => {
      const prev = swapped[i - 1];
      return prev === undefined || canFollow(q.mode, prev, t, 'pop');
    });
    const rng = answerRng();
    const tokens = fits ? swapped : chromaticPhrase(rng, q.mode, answer).tokens;
    return progressionMusical(voice(rng, q, q.mode, answer, tokens));
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseChromaticItem(a);
    const y = parseChromaticItem(b);
    if (!x || !y) return 0;
    if (x.mode !== y.mode) return 0.1;
    const pcs = (token: string) => {
      const chord = tokenChord({ tonic: 'C', mode: x.mode }, token);
      return new Set(chordPitchClasses(chord.root, chord.type).map(chromaOf));
    };
    const pa = pcs(x.token);
    const pb = pcs(y.token);
    const shared = [...pa].filter((p) => pb.has(p)).length;
    // Gleicher Grundton (ii ↔ V/V, vi ↔ V⁷/ii) ist die typische Verwechslung.
    const sameRoot =
      parseToken(x.mode, x.token)?.def.interval === parseToken(y.mode, y.token)?.def.interval;
    return Math.min(0.95, 0.3 + 0.5 * (shared / Math.max(pa.size, pb.size)) + (sameRoot ? 0.2 : 0));
  },

  rtThresholdMs: (q) => 1500 + 500 * q.tokens.length,
};
