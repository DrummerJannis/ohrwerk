import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db, type DailyRecord, type LessonResultRecord } from '@/data/db';
import { primedQuery, type PrimedQuery } from '@/data/primed';
import { courseState, type CourseState, type ProgressMap } from '@/learning/courses/progress';
import { recommend, type Recommendation } from '@/learning/courses/recommend';
import type { CourseDef, UnitProgressData } from '@/learning/courses/types';
import { computeStreak, lastWeek, type Streak, type WeekDay } from '@/learning/streak';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { usePrimedQuery } from '@/ui/hooks/usePrimedQuery';
import { availableUnits, courseById, unitLessons, visibleCourses } from './catalog';

/**
 * Letzter bekannter Stand. Damit steht eine Seite schon beim ersten Zeichnen fertig da (etwa
 * die Kursseite nach dem Tipp auf einen Kurs), statt kurz leer zu sein: wichtig für den
 * Seitenwechsel, bei dem das Kursabzeichen von der Zeile an seinen Platz fliegt.
 */
let lastRows: UnitProgressData[] | undefined;

async function loadProgressRows(): Promise<UnitProgressData[]> {
  const rows = await db.unitProgress.toArray();
  lastRows = rows;
  return rows;
}

/** Für den Loader (D-189): frischt den letzten bekannten Stand vor dem Seitenwechsel auf. */
export const progressQuery = primedQuery('unit-progress', loadProgressRows);

/** Fortschritt aller Einheiten (live aus der Datenbank); undefined, solange er lädt. */
export function useProgress(): ProgressMap | undefined {
  const rows = useLiveQuery(loadProgressRows, [], lastRows);
  return useMemo(
    () => (rows ? new Map(rows.map((r: UnitProgressData) => [r.unitId, r])) : undefined),
    [rows],
  );
}

function isDoneFactory(progress: ProgressMap) {
  return (ref: { course: string; unit: string }) =>
    progress.get(`${ref.course}.${ref.unit}`)?.completedAt != null;
}

export function buildCourseState(course: CourseDef, progress: ProgressMap): CourseState {
  return courseState(
    course,
    availableUnits(course),
    progress,
    (i) => unitLessons(course, i).map(({ id, kind, title }) => ({ id, kind, title })),
    isDoneFactory(progress),
  );
}

export function useCourseState(course: CourseDef | null): CourseState | undefined {
  const progress = useProgress();
  return useMemo(
    () => (course && progress ? buildCourseState(course, progress) : undefined),
    [course, progress],
  );
}

export function useCourseStates(): CourseState[] | undefined {
  const progress = useProgress();
  return useMemo(
    () => (progress ? visibleCourses().map((c) => buildCourseState(c, progress)) : undefined),
    [progress],
  );
}

/** Wann in jedem Kurs zuletzt eine Lektion war. */
export const lastActivityQuery = primedQuery('last-activity', async () => {
  const map = new Map<string, number>();
  await db.lessonResults.orderBy('at').each((r) => {
    map.set(r.courseId, r.at);
  });
  return map;
});

/** Empfehlung „Weiter lernen“ (undefined während des Ladens, null wenn alles geschafft). */
export function useRecommendation():
  { recommendation: Recommendation | null; states: CourseState[] } | undefined {
  const progress = useProgress();
  const last = usePrimedQuery(lastActivityQuery);
  return useMemo(() => {
    if (!progress || !last) return undefined;
    const states = visibleCourses().map((c) => buildCourseState(c, progress));
    const recommendation = recommend(
      states.map((state) => ({ state, lastActivity: last.get(state.course.id) ?? null })),
    );
    return { recommendation, states };
  }, [progress, last]);
}

export interface TodayInfo {
  today: DailyRecord;
  streak: Streak;
  /** Die letzten sieben Tage bis heute (ältester zuerst): an welchen wurde gelernt? */
  week: WeekDay[];
}

/** Alle Tage mit Übungszeit: für Tagesziel, Streak und die Erinnerung ans Sichern. */
export const practiceDaysQuery = primedQuery('practice-days', () => db.daily.toArray());

/** Heutige Statistik und Streak (Tage mit mindestens einer Lektion). */
export function useToday(): TodayInfo | undefined {
  const days = usePrimedQuery(practiceDaysQuery);
  // Neu rechnen, sobald ein neuer Tag beginnt – auch wenn die App über Nacht offen blieb.
  const key = useDayKey();
  return useMemo(() => {
    if (!days) return undefined;
    const today = days.find((d) => d.day === key) ?? {
      day: key,
      seconds: 0,
      questions: 0,
      correct: 0,
      lessons: 0,
    };
    const active = days.filter((d) => d.lessons > 0).map((d) => d.day);
    const streak = computeStreak(active, key);
    return { today, streak, week: lastWeek(active, key, streak.protectedDays) };
  }, [days, key]);
}

/** Die letzten Lektionen, neueste zuerst. */
export function recentLessonsQuery(limit: number): PrimedQuery<LessonResultRecord[]> {
  return primedQuery(`recent-lessons:${String(limit)}`, () =>
    db.lessonResults.orderBy('at').reverse().limit(limit).toArray(),
  );
}

export function useRecentLessons(limit: number): LessonResultRecord[] | undefined {
  return usePrimedQuery(recentLessonsQuery(limit));
}

export { courseById };
