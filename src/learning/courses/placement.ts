import { buildJumpTest, type JumpTestSpec } from './jump';
import type { SectionNumber, UnitDef } from './types';

/**
 * Einstufungstest (D-114): Ein Kurs wird Abschnitt für Abschnitt geprüft, ab der aktuellen
 * Einheit. Jeder Abschnitt ist ein kurzer Springen-Test; wer ihn besteht, hat alle Einheiten
 * bis zu seinem Ende erledigt (übersprungen, noch nicht Gold). Der erste nicht bestandene
 * Abschnitt ist der Einstieg.
 */

export const PLACEMENT_ID = 'einstufung';
export const PLACEMENT_MIN_QUESTIONS = 6;
export const PLACEMENT_MAX_QUESTIONS = 10;
/** Fragen je Einheit im Abschnitt, bevor die Grenzen greifen. */
const QUESTIONS_PER_UNIT = 2;

export interface PlacementStep {
  section: SectionNumber;
  /** Prüft die Einheiten [from, to); bestanden heißt: alles vor `to` ist erledigt. */
  test: JumpTestSpec;
}

/** Fragen für einen Abschnitt mit `units` Einheiten; `limit` ist das Maximum des Kurses. */
export function placementQuestions(units: number, limit?: number): number {
  const wanted = Math.min(
    PLACEMENT_MAX_QUESTIONS,
    Math.max(PLACEMENT_MIN_QUESTIONS, units * QUESTIONS_PER_UNIT),
  );
  return limit === undefined ? wanted : Math.max(1, Math.min(wanted, limit));
}

/**
 * Schritte des Einstufungstests ab der Einheit `start` bis zum Kursende, einer je Abschnitt.
 * Der erste Schritt beginnt bei `start`, auch mitten in einem Abschnitt. Abschnitte ohne
 * abfragbare Bausteine fallen weg; sie gelten mit dem nächsten bestandenen Schritt als erledigt.
 */
export function placementSteps(
  units: readonly UnitDef[],
  start: number,
  options: { questions?: number; replays?: number } = {},
): PlacementStep[] {
  const steps: PlacementStep[] = [];
  let from = Math.max(0, start);
  while (from < units.length) {
    const section = units[from]?.section ?? 1;
    let to = from;
    while (to < units.length && units[to]?.section === section) to++;
    const test = buildJumpTest(units, from, to, {
      questions: placementQuestions(to - from, options.questions),
      ...(options.replays === undefined ? {} : { replays: options.replays }),
    });
    if (test) steps.push({ section, test });
    from = to;
  }
  return steps;
}

/** Wo es nach `passed` bestandenen Schritten weitergeht: Index der Einheit oder null (fertig). */
export function placementEntry(
  steps: readonly PlacementStep[],
  passed: number,
  units: number,
): number | null {
  if (passed <= 0) return steps[0]?.test.from ?? null;
  const last = steps[Math.min(passed, steps.length) - 1];
  const reached = last ? last.test.to : 0;
  return reached >= units ? null : reached;
}
