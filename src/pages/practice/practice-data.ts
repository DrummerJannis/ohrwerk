import { db } from '@/data/db';
import type { CustomExerciseRecord } from '@/data/db';
import { loadPrimed, primedQuery, type PrimedQuery } from '@/data/primed';
import type { PitchedVoice } from '@/audio/types';
import { newSeed } from '@/learning/courses/session-spec';
import {
  contrastPairsOf,
  dailySourceQuery,
  loadContrastDrill,
  type ContrastDrill,
} from '@/ui/learn/daily-data';
import { useSettings } from '@/state/settings-store';
import { routeLoader, type RouteParams } from '@/ui/motion/route-data';

/** Die eigenen Übungen, zuletzt geänderte zuerst. */
export const customExercisesQuery = primedQuery('custom-exercises', () =>
  db.customExercises.orderBy('updatedAt').reverse().toArray(),
);

/** Die häufigsten Verwechslungen der letzten Wochen, als Kontrast-Drills. */
/** Die häufigsten Verwechslungen, aus denselben Versuchen wie das Tagestraining (schwer). */
export const contrastQuery = primedQuery(
  'contrast-pairs',
  async () => contrastPairsOf(await loadPrimed(dailySourceQuery)),
  { heavy: true },
);

/** Üben kommt mit den Verwechslungen oben und den eigenen Übungen herein (D-189). */
export const practiceLoader = routeLoader(() => [contrastQuery, customExercisesQuery]);

/** Eine eigene Übung; null, wenn es sie (unter dieser Nummer) nicht gibt. */
export function customExerciseQuery(id: number): PrimedQuery<CustomExerciseRecord | null> {
  return primedQuery(`custom-exercise:${String(id)}`, async () =>
    Number.isInteger(id) ? ((await db.customExercises.get(id)) ?? null) : null,
  );
}

const customFrom = (params: RouteParams) =>
  params.id === undefined || params.id === 'neu' ? [] : [customExerciseQuery(Number(params.id))];

/** Bearbeiten und Starten einer eigenen Übung kommen mit ihr herein, nicht mit „Lädt …“. */
export const customExerciseLoader = routeLoader((_url, params) => customFrom(params));

export interface ContrastDrillInput {
  exercise: string;
  a: string;
  b: string;
  defaultVoice: PitchedVoice;
}

/**
 * Der Kontrast-Drill zu einem Paar, schon ausgewürfelt: Das Blatt gleitet mit der ersten Runde
 * herein. Weitere Runden würfeln neu.
 */
export function contrastDrillQuery(input: ContrastDrillInput): PrimedQuery<ContrastDrill | null> {
  const { exercise, a, b, defaultVoice } = input;
  return primedQuery(`contrast-drill:${JSON.stringify([exercise, a, b, defaultVoice])}`, () =>
    loadContrastDrill({ exercise, a, b, defaultVoice, seed: newSeed(Math.random) }),
  );
}

/** Der Drill zum Paar aus der Adresse; ohne Paar die Liste der Verwechslungen. */
export const contrastLoader = routeLoader((url) => {
  const exercise = url.searchParams.get('ex') ?? '';
  const a = url.searchParams.get('a') ?? '';
  const b = url.searchParams.get('b') ?? '';
  if (!exercise && !a && !b) return [contrastQuery];
  const { defaultVoice } = useSettings.getState();
  return [contrastDrillQuery({ exercise, a, b, defaultVoice })];
});
