import type { PitchedVoice } from '@/audio/types';
import { createRng } from '@/generators/rng';
import { EXAM_PASS, type ExamConditions, type ExamPart } from '@/learning/exam';
import {
  planTargets,
  type SequenceEntry,
  type SessionPart,
  type SessionSpec,
} from './runner/session';

/** Prüfungen für den Runner: feste Reihenfolge der Teile, Wiederholungen je Teil. */

/** Feste Reihenfolge: Teil für Teil, innerhalb eines Teils möglichst verschiedene Karten. */
export function examSequence(parts: readonly ExamPart[], seed: number): SequenceEntry[] {
  const rng = createRng((seed ^ 0x5eed) >>> 0);
  return parts.flatMap((part, index) =>
    planTargets(
      part.items.map((item) => ({ item, weight: 1 })),
      part.questions,
      rng,
    ).map((item) => ({ item, part: index })),
  );
}

/** Baut die Sitzung für den Runner: ohne Wiederholung falscher Antworten, ohne „Langsamer“. */
export function examSessionSpec(
  parts: readonly ExamPart[],
  options: { seed: number; voices: readonly PitchedVoice[]; conditions: ExamConditions },
): SessionSpec {
  const { seed, voices, conditions } = options;
  const sessionParts: SessionPart[] = parts.map((part) => ({
    exercise: part.exercise,
    label: part.title,
    maxReplays: part.replays + conditions.extraReplays,
    ...(part.prepSeconds ? { prepSeconds: part.prepSeconds } : {}),
    config: {
      items: part.items,
      voices,
      register: 'normal',
      ...(part.params ? { params: part.params } : {}),
    },
  }));
  const sequence = examSequence(parts, seed);
  return {
    parts: sessionParts,
    sequence,
    count: sequence.length,
    seed,
    retryWrong: false,
    passAt: EXAM_PASS,
    tempo: false,
    rtGoalMs: null,
    maxReplays: 1,
    allowSlower: false,
  };
}
