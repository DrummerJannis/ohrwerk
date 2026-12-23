import { db } from '@/data/db';
import { recordLessonResult, requestPersistentStorage } from '@/data/repos';
import type { SessionSummary } from '@/exercises/runner/session';
import { JUMP_ID, type JumpTestSpec } from '@/learning/courses/jump';
import { applyJump, applyLessonResult } from '@/learning/courses/progress';
import {
  computeStreak,
  dayKey,
  lastWeek,
  previousDay,
  streakMilestone,
  type WeekDay,
} from '@/learning/streak';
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

const SEEN_KEY = 'ohrwerk.dayMoment';

interface Seen {
  day: string;
  streak: boolean;
  goal: boolean;
}

function readSeen(): Seen | null {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (raw === null) return { day: '', streak: false, goal: false };
    const value = JSON.parse(raw) as Partial<Seen> | null;
    return {
      day: typeof value?.day === 'string' ? value.day : '',
      streak: value?.streak === true,
      goal: value?.goal === true,
    };
  } catch {
    return null;
  }
}

/**
 * Lerntag-Moment nach einer Lektion (D-134): Einmal am Tag springt der Serienzähler, und einmal
 * wird das erreichte Tagesziel gefeiert. Alles andere ergibt sich aus den Lerntagen.
 */
export interface DayMoment {
  day: string;
  /** Die Serie ist heute gewachsen (erster Lerntag heute, noch nicht gefeiert). */
  extended: boolean;
  /** Serie vor dieser Feier (für den Zähler) und jetzt. */
  from: number;
  days: number;
  /** Das Tagesziel ist erreicht und wurde heute noch nicht gefeiert. */
  goalReached: boolean;
  goal: number;
  lessonsToday: number;
  milestone: number | null;
  week: WeekDay[];
  freezes: number;
  untilFreeze: number | null;
  /** Diese Lektion hat einen Pausentag eingebracht. */
  freezeEarned: boolean;
  /** Gestern hat ein Pausentag die Serie gerettet. */
  savedYesterday: boolean;
}

/**
 * Nach dem Speichern: Gibt es heute etwas zu feiern, das noch nicht gezeigt wurde? Gezeigt wird
 * erst, wenn die Lernenden die Zusammenfassung verlassen (`markDayMomentSeen`).
 */
export async function dayMoment(goal: number, now = new Date()): Promise<DayMoment | null> {
  const safeGoal = Math.max(1, goal);
  const key = dayKey(now);
  const days = await db.daily.toArray();
  const lessonsToday = days.find((d) => d.day === key)?.lessons ?? 0;
  if (lessonsToday === 0) return null;
  const active = days.filter((d) => d.lessons > 0).map((d) => d.day);
  const streak = computeStreak(active, key);
  const seen = readSeen();
  // Ohne Speicher (privates Fenster): nur bei der ersten Lektion bzw. genau beim Ziel.
  const extended = seen ? !(seen.day === key && seen.streak) : lessonsToday === 1;
  const goalReached = seen
    ? lessonsToday >= safeGoal && !(seen.day === key && seen.goal)
    : lessonsToday === safeGoal;
  if (!extended && !goalReached) return null;
  const before = computeStreak(
    active.filter((d) => d !== key),
    key,
  );
  return {
    day: key,
    extended,
    from: extended ? before.days : streak.days,
    days: streak.days,
    goalReached,
    goal: safeGoal,
    lessonsToday,
    milestone: extended ? streakMilestone(streak.days) : null,
    week: lastWeek(active, key, streak.protectedDays),
    freezes: streak.freezes,
    untilFreeze: streak.untilFreeze,
    freezeEarned: extended && streak.freezes > before.freezes,
    savedYesterday: streak.protectedDays.includes(previousDay(key)),
  };
}

/** Merkt sich, dass der Moment gezeigt wurde (beides, was er enthielt). */
export function markDayMomentSeen(moment: DayMoment): void {
  try {
    const seen = readSeen();
    const today = seen?.day === moment.day ? seen : { day: moment.day, streak: false, goal: false };
    localStorage.setItem(
      SEEN_KEY,
      JSON.stringify({
        day: moment.day,
        streak: today.streak || moment.extended,
        goal: today.goal || moment.goalReached,
      }),
    );
  } catch {
    // Ohne Speicher wird eben nach den Lektionszahlen entschieden.
  }
}
