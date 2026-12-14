import { progressionMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { DIATONIC_TRIADS, parseToken, tokenChord, tokenFunction } from '@/generators/progression';
import { chordPitchClasses } from '@/theory/chords';
import type { Mode } from '@/theory/keys';
import { chromaOf, midiOf } from '@/theory/pitch';
import {
  cadenceChords,
  contextMusical,
  inContext,
  keyOf,
  pickKeyContext,
  type ContextChord,
  type KeyContext,
} from '../degrees/context';
import { pickItem, pickVoice, unique } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey, Playback } from '../types';
import {
  HARMONY_MODES,
  answerRng,
  chordDegreeItem,
  chordDegreeTokens,
  exampleKey,
  parseChordDegreeItem,
  toContextChords,
  voiceInKey,
} from './items';

export interface ChordDegreeQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  token: string;
  /** Der Akkord und, nach der Antwort, seine Auflösung zur Tonika. */
  chord: ContextChord;
  resolution: ContextChord[] | null;
}

function requireItem(item: ItemKey): { mode: Mode; token: string } {
  const parsed = parseChordDegreeItem(item);
  if (!parsed) throw new Error(`Keine Akkordstufen-Karte: ${item}`);
  return parsed;
}

const TONIC: Record<Mode, string> = { major: 'I', minor: 'i' };

/** Reihenfolge der Antwortknöpfe: wie in der Bausteinliste (I, ii, iii … V⁷). */
export function sortChordTokens(mode: Mode, tokens: readonly string[]): string[] {
  const order = chordDegreeTokens(mode);
  return [...tokens].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/** Akkord nach der Kadenz und (außer bei der Tonika) seine Auflösung. */
function chordAndResolution(
  rng: Rng,
  key: KeyContext,
  mode: Mode,
  token: string,
): { chord: ContextChord; resolution: ContextChord[] | null } {
  const tonic = TONIC[mode];
  if (token === tonic) {
    const [chord] = toContextChords(voiceInKey(rng, key, [token], 'classic', () => 2));
    return { chord: chord ?? { pitches: [], beats: 2 }, resolution: null };
  }
  // Subdominanten lösen über die Dominante auf, alles andere direkt zur Tonika.
  const path = tokenFunction(mode, token) === 'S' ? [token, 'V', tonic] : [token, tonic];
  const voiced = toContextChords(
    voiceInKey(rng, key, path, 'classic', (i, n) => (i === n - 1 ? 2 : 1.5)),
  );
  const first = voiced[0] ?? { pitches: [], beats: 2 };
  return { chord: { pitches: first.pitches, beats: 2 }, resolution: voiced };
}

/**
 * Akkordstufen: Nach einer Kadenz erklingt ein Akkord der Tonart. Welche Stufe
 * (oder Funktion) ist es? Nach der Antwort löst er sich zur Tonika auf.
 */
export const harmonyChordDegree: ExerciseLogic<ChordDegreeQuestion, string> = {
  id: 'harmony.chordDegree',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () =>
    HARMONY_MODES.flatMap((mode) => chordDegreeTokens(mode).map((t) => chordDegreeItem(mode, t))),
  isItem: (item) => parseChordDegreeItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { mode, token } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = pickKeyContext(rng, mode, 'cadence');
    return { item, voice, ...key, mode, token, ...chordAndResolution(rng, key, mode, token) };
  },

  example(item) {
    const { mode, token } = requireItem(item);
    const base = exampleKey(mode);
    const key: KeyContext = {
      ...base,
      cadence: cadenceChords(createRng(7), keyOf(base), midiOf(base.tonic)),
    };
    return {
      item,
      voice: 'piano',
      ...key,
      mode,
      token,
      ...chordAndResolution(createRng(3), key, mode, token),
    };
  },

  choices(config, q) {
    const pool = unique(
      (config.answerItems ?? config.items)
        .map(parseChordDegreeItem)
        .filter((p): p is { mode: Mode; token: string } => p !== null && p.mode === q.mode)
        .map((p) => p.token),
    );
    // Zu wenig Karten in diesem Tongeschlecht: die leitereigenen Dreiklänge plus die gefragte.
    const fallback = unique([...DIATONIC_TRIADS[q.mode], q.token]);
    return sortChordTokens(q.mode, pool.length >= 2 ? pool : fallback);
  },

  solution: (q) => q.token,

  evaluate(q, answer) {
    const correct = answer === q.token;
    return {
      correct,
      score: correct ? 1 : 0,
      confusion: { expected: q.item, given: chordDegreeItem(q.mode, answer) },
    };
  },

  playback(q) {
    const main = inContext(q, progressionMusical([q.chord]));
    const playback: Playback = {
      main,
      reference: contextMusical(q),
      canArpeggiate: false,
      tempo: 92,
    };
    if (q.resolution) playback.afterAnswer = progressionMusical(q.resolution);
    return playback;
  },

  answerPlayback(q, answer) {
    if (typeof answer !== 'string' || !parseToken(q.mode, answer)) return null;
    const [chord] = toContextChords(voiceInKey(answerRng(), q, [answer], 'classic', () => 2));
    return chord ? inContext(q, progressionMusical([chord])) : null;
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseChordDegreeItem(a);
    const y = parseChordDegreeItem(b);
    if (!x || !y) return 0;
    const ref = (mode: Mode, token: string) => {
      const chord = tokenChord({ tonic: 'C', mode }, token);
      return new Set(chordPitchClasses(chord.root, chord.type).map(chromaOf));
    };
    const pa = ref(x.mode, x.token);
    const pb = ref(y.mode, y.token);
    const shared = [...pa].filter((p) => pb.has(p)).length;
    const base = shared / Math.max(pa.size, pb.size);
    return x.mode === y.mode ? base : base * 0.3;
  },

  rtThresholdMs: () => 3000,
};
