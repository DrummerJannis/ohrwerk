import { describe, expect, it } from 'vitest';
import { exerciseIds } from '@/exercises/registry';
import { EXERCISE_TITLES, exerciseTitle } from './exercise-titles';

describe('Namen der Übungsarten', () => {
  it('benennt jede Übung eindeutig und kennt keine fremden', () => {
    const ids = exerciseIds();
    for (const id of ids) expect(EXERCISE_TITLES[id], id).toBeTruthy();
    expect(Object.keys(EXERCISE_TITLES).sort()).toEqual([...ids].sort());
    const titles = Object.values(EXERCISE_TITLES);
    expect(new Set(titles).size).toBe(titles.length);
    expect(exerciseTitle('gibt.esnicht')).toBe('gibt.esnicht');
  });
});
