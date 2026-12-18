import type { PitchedVoice } from '@/audio/types';
import type { SessionPart, SessionSpec } from '@/exercises/runner/session';
import type { ExerciseConfig } from '@/exercises/types';
import type { JumpTestSpec } from './jump';
import type { LessonSpec } from './types';

/** Klangfarben in Tests (Meilenstein, Springen): nicht nur das gewohnte Klavier. */
export const TEST_VOICES: readonly PitchedVoice[] = ['piano', 'epiano'];

/** Baut aus einer Lektion die Sitzung für den Runner. */
export function lessonSessionSpec(
  lesson: LessonSpec,
  defaultVoice: PitchedVoice,
  seed: number,
): SessionSpec {
  const config: ExerciseConfig = {
    items: lesson.items,
    voices: lesson.voices === 'default' ? [defaultVoice] : lesson.voices,
    register: lesson.register,
    ...(lesson.answerItems ? { answerItems: lesson.answerItems } : {}),
    ...(lesson.params ? { params: lesson.params } : {}),
  };
  const part: SessionPart = {
    exercise: lesson.exercise,
    config,
    ...(lesson.weights ? { weights: lesson.weights } : {}),
  };
  return {
    parts: [part],
    count: lesson.questions,
    seed,
    retryWrong: true,
    passAt: lesson.passAt,
    tempo: lesson.tempo,
    rtGoalMs: lesson.rtGoalMs,
    maxReplays: lesson.maxReplays,
    allowSlower: lesson.allowSlower,
  };
}

/** Springen-Test: wie ein Meilenstein über alle übersprungenen Einheiten. */
export function jumpSessionSpec(test: JumpTestSpec, seed: number): SessionSpec {
  return {
    parts: test.parts.map((part) => ({
      exercise: part.exercise,
      config: {
        items: part.items,
        voices: TEST_VOICES,
        register: 'normal',
        ...(part.params ? { params: part.params } : {}),
      },
    })),
    count: test.questions,
    seed,
    retryWrong: true,
    passAt: test.passAt,
    tempo: false,
    rtGoalMs: null,
    maxReplays: test.maxReplays,
    allowSlower: false,
  };
}

/** Einstufung: wie ein Springen-Test, aber ohne Wiederholung falscher Fragen. */
export function placementSessionSpec(test: JumpTestSpec, seed: number): SessionSpec {
  return { ...jumpSessionSpec(test, seed), retryWrong: false };
}

/** Zufälliger Startwert für eine neue Sitzung. */
export function newSeed(random: () => number): number {
  return Math.floor(random() * 0x1_0000_0000) >>> 0;
}
