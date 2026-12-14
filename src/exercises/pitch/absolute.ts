import { toneMusical, type Musical } from '@/audio/plan';
import { pickItem, pickVoice, rangeFor } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey, Register } from '../types';
import { circularDistance, parseIntPart } from './shared';

/**
 * Absolutes Gehör: Tonklasse ohne Referenz erkennen (`abs:<0–11>`, 0 = C).
 * Vor jeder Frage löschen schnelle Störtöne das Tonhöhengedächtnis der letzten Frage.
 */
export const PITCH_CLASSES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

/** Oktaven je Lage (wissenschaftliche Zählung, C4 = 60). */
export const ABSOLUTE_OCTAVES: Record<Register, readonly number[]> = {
  narrow: [4],
  normal: [3, 4, 5],
  wide: [2, 3, 4, 5, 6],
};

export function absoluteItem(pc: number): ItemKey {
  return `abs:${String(pc)}`;
}

export function parseAbsoluteItem(item: ItemKey): number | null {
  const [kind, value] = item.split(':');
  if (kind !== 'abs') return null;
  const pc = parseIntPart(value);
  return pc !== null && pc >= 0 && pc <= 11 ? pc : null;
}

export interface AbsoluteQuestion extends BaseQuestion {
  pc: number;
  pitch: number;
  /** Störtöne vor der Frage. */
  interference: number[];
}

function requirePc(item: ItemKey): number {
  const pc = parseAbsoluteItem(item);
  if (pc === null) throw new Error(`Keine Tonklassen-Karte: ${item}`);
  return pc;
}

const INTERFERENCE_NOTES = 6;

function interferenceMusical(pitches: readonly number[]): Musical {
  const beats = 0.3;
  return {
    notes: pitches.map((pitch, i) => ({ beat: i * beats, beats, pitch, vel: 0.55, tag: 'noise' })),
    // Danach eine kurze Pause, bevor der gesuchte Ton kommt.
    length: pitches.length * beats + 1.5,
  };
}

export const pitchAbsolute: ExerciseLogic<AbsoluteQuestion, string> = {
  id: 'pitch.absolute',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => PITCH_CLASSES.map(absoluteItem),
  isItem: (item) => parseAbsoluteItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const pc = requirePc(item);
    const voice = pickVoice(config, rng);
    const range = rangeFor(config.register, voice);
    const candidates = ABSOLUTE_OCTAVES[config.register]
      .map((oct) => 12 * (oct + 1) + pc)
      .filter((p) => p >= range.low && p <= range.high);
    const pitch = candidates.length > 0 ? rng.pick(candidates) : 60 + pc;
    // Störtöne: zufällige chromatische Töne rund um die Frage, nie die gesuchte Tonklasse.
    const interference = Array.from({ length: INTERFERENCE_NOTES }, () => {
      let p = rng.int(Math.max(36, pitch - 14), Math.min(96, pitch + 14));
      if (p % 12 === pc) p += rng.chance(0.5) ? 1 : -1;
      return p;
    });
    return { item, voice, pc, pitch, interference };
  },

  example(item) {
    const pc = requirePc(item);
    return { item, voice: 'piano', pc, pitch: 60 + pc, interference: [] };
  },

  choices(config, q) {
    const pcs = new Set(
      (config.answerItems ?? config.items).map(parseAbsoluteItem).filter((p) => p !== null),
    );
    pcs.add(q.pc);
    return PITCH_CLASSES.filter((pc) => pcs.has(pc)).map(String);
  },

  solution: (q) => String(q.pc),

  evaluate(q, answer) {
    const correct = answer === String(q.pc);
    const given = parseAbsoluteItem(`abs:${answer}`);
    return correct || given === null
      ? { correct, score: correct ? 1 : 0 }
      : { correct, score: 0, confusion: { expected: q.item, given: absoluteItem(given) } };
  },

  playback: (q) => {
    const playback = {
      main: toneMusical(q.pitch, 2),
      canArpeggiate: false,
      tempo: 100,
    };
    return q.interference.length > 0
      ? { ...playback, prelude: interferenceMusical(q.interference) }
      : playback;
  },

  /** „Deine Antwort“: die genannte Tonklasse in derselben Oktave. */
  answerPlayback(q, answer) {
    const pc = parseAbsoluteItem(`abs:${answer}`);
    if (pc === null) return null;
    return toneMusical(q.pitch - q.pc + pc, 2);
  },

  similarity(a, b) {
    const x = parseAbsoluteItem(a);
    const y = parseAbsoluteItem(b);
    if (x === null || y === null) return 0;
    return 1 - circularDistance(x, y) / 7;
  },

  rtThresholdMs: () => 3000,
};
