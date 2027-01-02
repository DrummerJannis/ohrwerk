import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/data/db';
import { forgetPrimed, peekPrimed } from '@/data/primed';
import { useSettings } from '@/state/settings-store';
import {
  contrastDrillQuery,
  contrastLoader,
  contrastQuery,
  customExerciseLoader,
  customExerciseQuery,
} from './practice-data';

const at = (path: string) => new Request(`http://localhost${path}`);

beforeEach(async () => {
  await db.open();
  await db.customExercises.clear();
  forgetPrimed();
});

describe('Üben vorladen (D-189)', () => {
  it('holt die eigene Übung aus der Adresse, für „neu“ und Unsinn nichts', async () => {
    const id = Number(
      await db.customExercises.add({
        name: 'Terzen',
        createdAt: 1,
        updatedAt: 1,
        lastUsedAt: null,
        units: [],
        excluded: [],
        parts: [],
        questions: 20,
        maxReplays: null,
        retryWrong: true,
        voices: ['piano'],
        register: 'normal',
      }),
    );
    await customExerciseLoader({
      request: at(`/ueben/eigene/${String(id)}`),
      params: { id: String(id) },
    });
    expect(peekPrimed(customExerciseQuery(id))?.name).toBe('Terzen');
    await customExerciseLoader({ request: at('/ueben/eigene/neu'), params: { id: 'neu' } });
    expect(peekPrimed(customExerciseQuery(Number.NaN))).toBeUndefined();
    await customExerciseLoader({ request: at('/ueben/eigene/x/start'), params: { id: 'x' } });
    expect(peekPrimed(customExerciseQuery(Number.NaN))).toBeNull();
  });

  it('Kontrast: mit Paar der ausgewürfelte Drill, ohne Paar die Liste der Verwechslungen', async () => {
    await contrastLoader({ request: at('/ueben/kontrast'), params: {} });
    expect(peekPrimed(contrastQuery)).toEqual([]);
    const pair = { exercise: 'interval.identify', a: 'interval:k3:up', b: 'interval:g3:up' };
    const search = new URLSearchParams({ ex: pair.exercise, a: pair.a, b: pair.b });
    await contrastLoader({ request: at(`/ueben/kontrast?${search.toString()}`), params: {} });
    const { defaultVoice } = useSettings.getState();
    const drill = peekPrimed(contrastDrillQuery({ ...pair, defaultVoice }));
    expect(drill?.spec.parts.length).toBeGreaterThan(0);
  });
});
