import { db } from '@/data/db';
import { recordLessonResult, requestPersistentStorage } from '@/data/repos';
import type { SessionSummary } from '@/exercises/runner/session';
import { JUMP_ID, type JumpTestSpec } from '@/learning/courses/jump';
import { applyJump, applyLessonResult } from '@/learning/courses/progress';
import { computeStreak, dayKey } from '@/learning/streak';
import {
  unitId,
  type CourseDef,
  type LessonSpec,
  type UnitDef,
  type UnitProgressData,
} from '@/learning/courses/types';
import { refreshGold } from './gold';

/** Speichert Lektionsergebnisse und Fortschritt (immer mit frischem Stand aus der Datenbank). */

export interface SavedOutcome {
  /** Diese Lektion hat die Einheit gerade abgeschlossen (Meilenstein zum ersten Mal bestanden). */
  unitCompleted: boolean;
}

let persistRequested = false;

function askPersistOnce(): void {
  if (persistRequested) return;
  persistRequested = true;
  void requestPersistentStorage();
}

export async function saveLessonOutcome(input: {
  course: CourseDef;
  unit: UnitDef;
  lesson: LessonSpec;
  summary: SessionSummary;
  sessionId: number | null;
  now?: number;
}): Promise<SavedOutcome> {
  const { course, unit, lesson, summary } = input;
  const now = input.now ?? Date.now();
  const id = unitId(course.id, unit.slug);
  const previous = await db.unitProgress.get(id);
  const next = applyLessonResult(previous, course.id, unit.slug, lesson.id, summary.passed, now);
  await recordLessonResult(
    {
      at: now,
      sessionId: input.sessionId ?? 0,
      courseId: course.id,
      unitId: id,
      lessonId: lesson.id,
      title: lesson.title,
      accuracy: summary.accuracy,
      score: summary.score,
      medianRtMs: summary.medianRtMs,
      passed: summary.passed,
      tempoMissed: tempoMissed(summary),
    },
    [next],
  );
  askPersistOnce();
  await refreshGold(now).catch(() => undefined);
  return { unitCompleted: previous?.completedAt == null && next.completedAt !== null };
}

export async function saveJumpOutcome(input: {
  course: CourseDef;
  units: readonly UnitDef[];
  test: JumpTestSpec;
  summary: SessionSummary;
  sessionId: number | null;
  title: string;
  /** Springen-Test oder Einstufung. */
  lessonId?: string;
  now?: number;
}): Promise<SavedOutcome> {
  const { course, units, test, summary } = input;
  const now = input.now ?? Date.now();
  // Ziel ist die Einheit nach dem Test; endet er mit dem Kurs, die letzte geprüfte.
  const target = units[test.to] ?? units[test.to - 1];
  if (!target) throw new Error('Springen-Ziel fehlt');
  let changed: UnitProgressData[] = [];
  if (summary.passed) {
    const rows = await db.unitProgress.where('courseId').equals(course.id).toArray();
    const progress = new Map(rows.map((r) => [r.unitId, r]));
    changed = applyJump(course.id, units, test.to, progress, now);
  }
  await recordLessonResult(
    {
      at: now,
      sessionId: input.sessionId ?? 0,
      courseId: course.id,
      unitId: unitId(course.id, target.slug),
      lessonId: input.lessonId ?? JUMP_ID,
      title: input.title,
      accuracy: summary.accuracy,
      score: summary.score,
      medianRtMs: summary.medianRtMs,
      passed: summary.passed,
      tempoMissed: tempoMissed(summary),
    },
    changed,
  );
  askPersistOnce();
  await refreshGold(now).catch(() => undefined);
  return { unitCompleted: changed.length > 0 };
}

function tempoMissed(summary: SessionSummary): boolean {
  return summary.tempoNeeded !== null && summary.fastCorrect < summary.tempoNeeded;
}

export interface GoalReached {
  goal: number;
  /** Streak in Tagen, einschließlich heute. */
  streakDays: number;
}

/**
 * Nach dem Speichern: Hat genau diese Lektion das Tagesziel erreicht? Dann mit Streak, für einen
 * ruhigen Hinweis in der Zusammenfassung. Spätere Lektionen am selben Tag melden nichts mehr.
 */
export async function goalJustReached(goal: number, now = new Date()): Promise<GoalReached | null> {
  const safeGoal = Math.max(1, goal);
  const days = await db.daily.toArray();
  const key = dayKey(now);
  const today = days.find((d) => d.day === key);
  if (today?.lessons !== safeGoal) return null;
  const active = days.filter((d) => d.lessons > 0).map((d) => d.day);
  return { goal: safeGoal, streakDays: computeStreak(active, key).days };
}
