import { MILESTONE_ID } from './lessons';
import type {
  CourseDef,
  LessonKind,
  SectionNumber,
  UnitDef,
  UnitProgressData,
  UnitRef,
} from './types';
import { unitId } from './types';

export type UnitStatus = 'locked' | 'open' | 'completed' | 'gold';
export type LessonStatus = 'locked' | 'open' | 'passed';

export interface LessonRef {
  id: string;
  kind: LessonKind;
  title: string;
}

export interface LessonState extends LessonRef {
  status: LessonStatus;
}

export interface UnitState {
  unit: UnitDef;
  index: number;
  id: string;
  status: UnitStatus;
  lessons: LessonState[];
  /** Nächste offene Lektion, solange die Einheit nicht abgeschlossen ist. */
  nextLesson: string | null;
  /** Später erschienen, aber vor deiner Position (D-016). */
  isNew: boolean;
  skipped: boolean;
  /** Noch nicht erfüllte Voraussetzungen aus anderen Kursen. */
  missing: UnitRef[];
}

export interface CourseState {
  course: CourseDef;
  units: UnitState[];
  /** Index der aktuellen Einheit (erste offene, nicht abgeschlossene); null = Kurs fertig. */
  current: number | null;
  section: SectionNumber;
  completedCount: number;
}

export type ProgressMap = ReadonlyMap<string, UnitProgressData>;
export type LessonsOf = (index: number) => readonly LessonRef[];
/** Ist eine Einheit (auch aus einem anderen Kurs) abgeschlossen? */
export type IsDone = (ref: UnitRef) => boolean;

function hasActivity(p: UnitProgressData | undefined): boolean {
  return p !== undefined && (p.completedAt !== null || p.passed.length > 0);
}

/**
 * Berechnet den Zustand eines Kurses aus dem gespeicherten Fortschritt.
 * Freischaltung: der Reihe nach; eine Einheit ist auch offen, wenn danach schon gelernt wurde
 * (dann ist sie später erschienen und als „neu“ markiert).
 */
export function courseState(
  course: CourseDef,
  units: readonly UnitDef[],
  progress: ProgressMap,
  lessonsOf: LessonsOf,
  isDone: IsDone = () => true,
): CourseState {
  const records = units.map((u) => progress.get(unitId(course.id, u.slug)));
  const completed = records.map((r) => r?.completedAt != null);
  const laterActivity = records.map((_, i) => records.slice(i + 1).some(hasActivity));
  const reachableAt = (index: number) =>
    index === 0 || completed[index - 1] === true || laterActivity[index] === true;

  const states: UnitState[] = units.map((unit, index) => {
    const record = records[index];
    const done = completed[index] === true;
    const missing = (unit.requires ?? []).filter((ref) => !isDone(ref));
    const unlocked = done || (reachableAt(index) && missing.length === 0);
    const passed = new Set(record?.passed ?? []);

    let blocked = !unlocked;
    const lessons: LessonState[] = lessonsOf(index).map((lesson) => {
      if (done || passed.has(lesson.id)) return { ...lesson, status: 'passed' };
      if (blocked) return { ...lesson, status: 'locked' };
      blocked = true;
      return { ...lesson, status: 'open' };
    });

    const status: UnitStatus = done
      ? record?.goldAt != null
        ? 'gold'
        : 'completed'
      : unlocked
        ? 'open'
        : 'locked';

    return {
      unit,
      index,
      id: unitId(course.id, unit.slug),
      status,
      lessons,
      nextLesson: status === 'open' ? (lessons.find((l) => l.status === 'open')?.id ?? null) : null,
      isNew: !done && laterActivity[index] === true,
      skipped: record?.skipped === true,
      missing,
    };
  });

  // Aktuell ist die erste offene Einheit, die nicht „neu“ ist; sonst die erste offene.
  // Ist keine offen, aber eine nur durch eine Voraussetzung aus einem anderen Kurs gesperrt,
  // ist sie die aktuelle: Der Kurs ist dann nicht „abgeschlossen“, und Springen bleibt möglich.
  const open = states.filter((s) => s.status === 'open');
  const waiting = states.find(
    (s) => s.status === 'locked' && s.missing.length > 0 && reachableAt(s.index),
  );
  const currentState = open.find((s) => !s.isNew) ?? open[0] ?? waiting;
  const current = currentState ? currentState.index : null;
  const lastSection = units.at(-1)?.section ?? 1;
  return {
    course,
    units: states,
    current,
    section: currentState?.unit.section ?? lastSection,
    completedCount: completed.filter(Boolean).length,
  };
}

/** Trägt ein Lektionsergebnis in den Fortschritt einer Einheit ein. */
export function applyLessonResult(
  previous: UnitProgressData | undefined,
  courseId: string,
  slug: string,
  lessonId: string,
  passed: boolean,
  now: number,
): UnitProgressData {
  const base: UnitProgressData = previous ?? {
    unitId: unitId(courseId, slug),
    courseId,
    passed: [],
    completedAt: null,
    skipped: false,
    goldAt: null,
    updatedAt: now,
  };
  if (!passed) return { ...base, updatedAt: now };
  const passedIds = base.passed.includes(lessonId) ? base.passed : [...base.passed, lessonId];
  const completedAt = base.completedAt ?? (lessonId === MILESTONE_ID ? now : null);
  return { ...base, passed: passedIds, completedAt, updatedAt: now };
}

/**
 * Springen bestanden: alle Einheiten vor `toIndex` gelten als abgeschlossen (übersprungen),
 * soweit sie es nicht schon sind. Gibt nur die geänderten Einträge zurück.
 */
export function applyJump(
  courseId: string,
  units: readonly UnitDef[],
  toIndex: number,
  progress: ProgressMap,
  now: number,
): UnitProgressData[] {
  const changed: UnitProgressData[] = [];
  units.slice(0, toIndex).forEach((unit) => {
    const id = unitId(courseId, unit.slug);
    const previous = progress.get(id);
    if (previous?.completedAt != null) return;
    changed.push({
      unitId: id,
      courseId,
      passed: previous?.passed ?? [],
      completedAt: now,
      skipped: true,
      goldAt: null,
      updatedAt: now,
    });
  });
  return changed;
}

/** Erste Einheit eines Abschnitts (für „Abschnitt überspringen“). */
export function firstUnitOfSection(units: readonly UnitDef[], section: SectionNumber): number {
  return units.findIndex((u) => u.section === section);
}
