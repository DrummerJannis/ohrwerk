import type { PitchedVoice } from '@/audio/types';
import type { SessionSpec } from '@/exercises/runner/session';
import type { ExerciseId, ItemKey, ParamValue, Register } from '@/exercises/types';
import { unitParams } from './courses/jump';
import { unitItems } from './courses/lessons';
import { unitId, type CourseDef, type UnitDef } from './courses/types';

/**
 * Eigene Übungen (D-115): Bausteine sind Einheiten aus beliebigen Kursen. Daraus entstehen Teile
 * (eine Übung mit ihren Karten und Einstellungen); einzelne Karten lassen sich abwählen.
 */

export const CUSTOM_QUESTIONS = [10, 20, 30, 50] as const;
/** Höchstzahl „Nochmal“ je Frage; null = unbegrenzt. */
export const CUSTOM_REPLAYS = [null, 3, 1] as const;
export const CUSTOM_NAME_MAX = 60;

export interface CustomPartSpec {
  exercise: ExerciseId;
  items: ItemKey[];
  params?: Record<string, ParamValue>;
}

/** Alles, was eine eigene Übung ausmacht (ohne Datenbank-Felder). */
export interface CustomDraft {
  name: string;
  /** Gewählte Einheiten als `${kurs}.${slug}`, in Auswahlreihenfolge. */
  units: string[];
  /** Abgewählte Karten (Feinauswahl). */
  excluded: ItemKey[];
  questions: number;
  maxReplays: number | null;
  retryWrong: boolean;
  voices: PitchedVoice[];
  register: Register;
}

export type CustomProblem = 'noName' | 'noUnits' | 'noItems' | 'noVoices';

export interface CustomUnit {
  course: CourseDef;
  unit: UnitDef;
  id: string;
}

/** Einheiten, die sich als Baustein eignen (mit abfragbaren Karten). */
export function customUnits(course: CourseDef, units: readonly UnitDef[]): CustomUnit[] {
  return units
    .filter((unit) => unitItems(unit).length > 0)
    .map((unit) => ({ course, unit, id: unitId(course.id, unit.slug) }));
}

function paramsKey(params: Readonly<Record<string, ParamValue>> | undefined): string {
  if (!params) return '';
  return JSON.stringify(
    Object.keys(params)
      .sort()
      .map((k) => [k, params[k]]),
  );
}

/**
 * Teile aus den gewählten Einheiten: gleiche Übung mit gleichen Einstellungen wird zusammengefasst,
 * abgewählte Karten fallen weg, leere Teile auch. Die Reihenfolge folgt der ersten Einheit je Teil.
 */
export function customParts(
  chosen: readonly CustomUnit[],
  excluded: readonly ItemKey[] = [],
): CustomPartSpec[] {
  const skip = new Set(excluded);
  const parts = new Map<string, CustomPartSpec>();
  for (const { unit } of chosen) {
    const params = unitParams(unit);
    const key = `${unit.exercise}|${paramsKey(params)}`;
    const part = parts.get(key) ?? {
      exercise: unit.exercise,
      items: [],
      ...(params ? { params: { ...params } } : {}),
    };
    for (const item of unitItems(unit)) {
      if (!part.items.includes(item)) part.items.push(item);
    }
    parts.set(key, part);
  }
  return [...parts.values()]
    .map((part) => ({ ...part, items: part.items.filter((item) => !skip.has(item)) }))
    .filter((part) => part.items.length > 0);
}

/** Alle Karten der gewählten Einheiten, ohne Abwahl (für die Feinauswahl). */
export function customItemGroups(
  chosen: readonly CustomUnit[],
): { exercise: ExerciseId; units: CustomUnit[]; items: ItemKey[] }[] {
  const groups = new Map<string, { exercise: ExerciseId; units: CustomUnit[]; items: ItemKey[] }>();
  for (const entry of chosen) {
    const key = `${entry.unit.exercise}|${paramsKey(unitParams(entry.unit))}`;
    const group = groups.get(key) ?? { exercise: entry.unit.exercise, units: [], items: [] };
    group.units.push(entry);
    for (const item of unitItems(entry.unit)) {
      if (!group.items.includes(item)) group.items.push(item);
    }
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function customProblem(
  draft: CustomDraft,
  parts: readonly CustomPartSpec[],
): CustomProblem | null {
  if (draft.name.trim().length === 0) return 'noName';
  if (draft.units.length === 0) return 'noUnits';
  if (parts.length === 0) return 'noItems';
  if (draft.voices.length === 0) return 'noVoices';
  return null;
}

/** Sitzung zu einer eigenen Übung: frei geübt, ohne Bestehen und ohne Zeitziel. */
export function customSessionSpec(
  exercise: Pick<CustomDraft, 'questions' | 'maxReplays' | 'retryWrong' | 'voices' | 'register'> & {
    parts: readonly CustomPartSpec[];
  },
  seed: number,
): SessionSpec {
  return {
    parts: exercise.parts.map((part) => ({
      exercise: part.exercise,
      config: {
        items: part.items,
        voices: exercise.voices,
        register: exercise.register,
        ...(part.params ? { params: part.params } : {}),
      },
    })),
    count: exercise.questions,
    seed,
    retryWrong: exercise.retryWrong,
    passAt: 0.8,
    tempo: false,
    rtGoalMs: null,
    maxReplays: exercise.maxReplays,
    allowSlower: true,
  };
}
