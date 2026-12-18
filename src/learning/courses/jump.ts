import type { ExerciseId, ItemKey, ParamValue } from '@/exercises/types';
import { PASS_MILESTONE, unitItems } from './lessons';
import type { UnitDef } from './types';

export const JUMP_ID = 'springen';

export interface TestPart {
  exercise: ExerciseId;
  items: readonly ItemKey[];
  params?: Readonly<Record<string, ParamValue>>;
}

/** Springen-Test: Wer ihn besteht, hat alle Einheiten vor dem Ziel abgeschlossen. */
export interface JumpTestSpec {
  /** Erste Einheit, die geprüft wird (die aktuelle). */
  from: number;
  /** Ziel: diese Einheit wird frei. */
  to: number;
  parts: TestPart[];
  questions: number;
  passAt: number;
  maxReplays: number;
}

/** Parameter einer Einheit für Tests: die der letzten Lektion (Meilenstein). */
export function unitParams(unit: UnitDef): Readonly<Record<string, ParamValue>> | undefined {
  return unit.stages?.at(-1)?.params ?? unit.params;
}

export function buildJumpTest(
  units: readonly UnitDef[],
  from: number,
  to: number,
  options: { questions?: number; replays?: number } = {},
): JumpTestSpec | null {
  if (from < 0 || to <= from || to > units.length) return null;
  const byExercise = new Map<ExerciseId, TestPart>();
  for (const unit of units.slice(from, to)) {
    const existing = byExercise.get(unit.exercise);
    const items = [...new Set([...(existing?.items ?? []), ...unitItems(unit)])];
    const part: TestPart = { exercise: unit.exercise, items };
    const params = unitParams(unit) ?? existing?.params;
    if (params) part.params = params;
    byExercise.set(unit.exercise, part);
  }
  const parts = [...byExercise.values()].filter((p) => p.items.length > 0);
  if (parts.length === 0) return null;
  return {
    from,
    to,
    parts,
    questions: options.questions ?? (to - from > 3 ? 20 : 15),
    passAt: PASS_MILESTONE,
    maxReplays: options.replays ?? 1,
  };
}
