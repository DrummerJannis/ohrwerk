import { describe, expect, it } from 'vitest';
import { intervalsCourse } from './intervals';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import { createSession } from '@/exercises/runner/session';
import { buildJumpTest } from '@/learning/courses/jump';
import { buildLessons } from '@/learning/courses/lessons';
import {
  jumpSessionSpec,
  lessonSessionSpec,
  newSeed,
  TEST_VOICES,
} from '@/learning/courses/session-spec';

const units = intervalsCourse.units.filter((u) => hasExercise(u.exercise));

describe('Sitzungen aus Lektionen', () => {
  it('übernimmt Fragen, Grenzen und Hilfen einer Lektion', () => {
    const lessons = buildLessons(units, 0, exerciseLogic);
    const intro = lessons[0];
    const milestone = lessons.at(-1);
    if (!intro || !milestone) throw new Error('Lektionen fehlen');

    const spec = lessonSessionSpec(intro, 'organ', 7);
    expect(spec.count).toBe(intro.questions);
    expect(spec.passAt).toBe(intro.passAt);
    expect(spec.seed).toBe(7);
    expect(spec.retryWrong).toBe(true);
    const voices = spec.parts[0]?.config.voices;
    expect(voices).toEqual(intro.voices === 'default' ? ['organ'] : intro.voices);

    const test = lessonSessionSpec(milestone, 'organ', 7);
    expect(test.maxReplays).toBe(milestone.maxReplays);
    expect(test.allowSlower).toBe(false);
    expect(createSession(test, exerciseLogic).slots).toHaveLength(milestone.questions);
  });

  it('baut für jede Lektion des Kurses eine lauffähige Sitzung', () => {
    units.forEach((_, index) => {
      for (const lesson of buildLessons(units, index, exerciseLogic)) {
        const state = createSession(lessonSessionSpec(lesson, 'piano', index + 1), exerciseLogic);
        expect(state.slots.length).toBe(lesson.questions);
      }
    });
  });

  it('macht aus dem Springen-Test eine strenge Sitzung', () => {
    const test = buildJumpTest(units, 0, 9);
    if (!test) throw new Error('Test fehlt');
    const spec = jumpSessionSpec(test, 3);
    expect(spec.count).toBe(20);
    expect(spec.maxReplays).toBe(1);
    expect(spec.allowSlower).toBe(false);
    expect(spec.parts.every((p) => p.config.voices === TEST_VOICES)).toBe(true);
    const state = createSession(spec, exerciseLogic);
    expect(state.slots).toHaveLength(20);
    // Über mehrere Übungen hinweg (Erkennen und Nachspielen).
    const across = buildJumpTest(units, 8, 12);
    if (!across) throw new Error('Test fehlt');
    const exercises = new Set(
      createSession(jumpSessionSpec(across, 5), exerciseLogic).slots.map((s) => s.exercise),
    );
    expect(exercises.size).toBeGreaterThan(1);
  });

  it('erzeugt Startwerte im gültigen Bereich', () => {
    expect(newSeed(() => 0)).toBe(0);
    expect(newSeed(() => 0.999_999_999)).toBeLessThan(2 ** 32);
    expect(Number.isInteger(newSeed(Math.random))).toBe(true);
  });
});
