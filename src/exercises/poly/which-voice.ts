import type { Rng } from '@/generators/rng';
import { pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { isChordTone, retry, stepMidi, twoChords, withVoiceAlone } from './shared';

/** Stimmen des vierstimmigen Satzes von oben nach unten. */
export const PARTS = ['s', 'a', 't', 'b'] as const;
export type Part = (typeof PARTS)[number];

/** Index im Klang (von unten): Bass 0, Tenor 1, Alt 2, Sopran 3. */
const INDEX: Record<Part, number> = { b: 0, t: 1, a: 2, s: 3 };

/** Karte „Welche Stimme bewegt sich?“, z. B. `voice:a`. */
export function partItem(part: Part): ItemKey {
  return `voice:${part}`;
}

export function parsePartItem(item: ItemKey): Part | null {
  const [kind, part, rest] = item.split(':');
  if (kind !== 'voice' || rest !== undefined) return null;
  return (PARTS as readonly string[]).includes(part ?? '') ? (part as Part) : null;
}

export interface WhichVoiceQuestion extends BaseQuestion {
  part: Part;
  /** Vierstimmige Klänge von unten: Bass, Tenor, Alt, Sopran (MIDI). */
  first: number[];
  second: number[];
  /** Bei „Außenstimmen“: Diese Mittelstimme bewegt sich zusätzlich (Ablenkung). */
  inner: Part | null;
}

const BASS_RANGE = { low: 40, high: 55 };
const TENOR_RANGE = { low: 50, high: 64 };
const SOPRANO_RANGE = { low: 62, high: 79 };
const LIMITS = { low: 38, high: 81 };

/** Leitereigener Dreiklang vierstimmig: Grundton im Bass, darüber enge Lage (Leiterstufen). */
function chordSteps(rng: Rng, tonic: number, root: number): number[] | null {
  const bass = root - 7;
  const bassMidi = stepMidi(tonic, bass);
  if (bassMidi < BASS_RANGE.low || bassMidi > BASS_RANGE.high) return null;
  const tenors: number[] = [];
  for (let s = bass + 3; s <= bass + 11; s++) {
    const midi = stepMidi(tonic, s);
    if (isChordTone(root, s) && midi >= TENOR_RANGE.low && midi <= TENOR_RANGE.high) tenors.push(s);
  }
  if (tenors.length === 0) return null;
  const tenor = rng.pick(tenors);
  const next = (s: number) => {
    let n = s + 1;
    while (!isChordTone(root, n)) n++;
    return n;
  };
  const alto = next(tenor);
  const soprano = next(alto);
  const sopranoMidi = stepMidi(tonic, soprano);
  if (sopranoMidi < SOPRANO_RANGE.low || sopranoMidi > SOPRANO_RANGE.high) return null;
  return [bass, tenor, alto, soprano];
}

/** Bewegt eine Stimme um `d` Stufen, ohne Kreuzung und ohne Einklang mit den Nachbarn. */
function moved(tonic: number, steps: readonly number[], index: number, d: number): number[] | null {
  const next = [...steps];
  next[index] = (steps[index] ?? 0) + d;
  const midi = next.map((s) => stepMidi(tonic, s));
  for (let i = 1; i < midi.length; i++) {
    if ((midi[i] ?? 0) <= (midi[i - 1] ?? 0)) return null;
  }
  if ((midi[0] ?? 0) < LIMITS.low || (midi.at(-1) ?? 0) > LIMITS.high) return null;
  return next;
}

function requireItem(item: ItemKey): Part {
  const part = parsePartItem(item);
  if (!part) throw new Error(`Keine Stimmen-Karte: ${item}`);
  return part;
}

/** Ob sich zusätzlich eine Mittelstimme bewegt (Einheit „Außenstimmen im Satz“). */
export function innerMoves(config: ExerciseConfig): boolean {
  return stringParam(config, 'inner', 'hold') === 'move';
}

/** Beispiele in C-Dur: C-Dur-Akkord, die gefragte Stimme geht einen Schritt hinauf. */
const EXAMPLE_FIRST = [-7, -3, 0, 2];

/**
 * Vierstimmiger Satz, zwei Klänge: Genau eine Stimme bewegt sich (Sopran, Alt, Tenor oder Bass).
 * Mit `params.inner = 'move'` bewegt sich zusätzlich eine Mittelstimme, gefragt ist dann die
 * bewegte Außenstimme.
 */
export const polyWhichVoice: ExerciseLogic<WhichVoiceQuestion, ItemKey> = {
  id: 'poly.whichVoice',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => PARTS.map(partItem),
  isItem: (item) => parsePartItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const part = requireItem(item);
    const voice = pickVoice(config, rng);
    const withInner = innerMoves(config) && (part === 's' || part === 'b');
    return retry(
      300,
      () => {
        const tonic = rng.int(55, 66);
        const root = rng.pick([0, 3, 4, 5]);
        const first = chordSteps(rng, tonic, root);
        if (!first) return null;
        let second = moved(tonic, first, INDEX[part], rng.pick([-2, -1, -1, 1, 1, 2]));
        if (!second) return null;
        let inner: Part | null = null;
        if (withInner) {
          inner = rng.pick(['a', 't'] as const);
          second = moved(tonic, second, INDEX[inner], rng.pick([-1, 1]));
          if (!second) return null;
        }
        return {
          item,
          voice,
          part,
          first: first.map((s) => stepMidi(tonic, s)),
          second: second.map((s) => stepMidi(tonic, s)),
          inner,
        };
      },
      () => polyWhichVoice.example(item),
    );
  },

  example(item) {
    const part = requireItem(item);
    const second = moved(60, EXAMPLE_FIRST, INDEX[part], 1) ?? EXAMPLE_FIRST;
    return {
      item,
      voice: 'piano',
      part,
      first: EXAMPLE_FIRST.map((s) => stepMidi(60, s)),
      second: second.map((s) => stepMidi(60, s)),
      inner: null,
    };
  },

  choices(config: ExerciseConfig) {
    const listed = config.answerItems ?? config.items;
    return PARTS.map(partItem).filter((item) => listed.includes(item));
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parsePartItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    const main = twoChords(q.first, q.second, 2);
    const index = INDEX[q.part];
    return {
      main,
      canArpeggiate: false,
      tempo: 76,
      solution: withVoiceAlone(main, [q.first[index] ?? 60, q.second[index] ?? 60]),
    };
  },

  answerPlayback: () => null,

  similarity(a, b) {
    const x = parsePartItem(a);
    const y = parsePartItem(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    return Math.abs(INDEX[x] - INDEX[y]) === 1 ? 0.6 : 0.3;
  },

  rtThresholdMs: () => 4000,
};
