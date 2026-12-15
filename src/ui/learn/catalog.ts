import { COURSES } from '@/content/courses';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import { buildJumpTest, type JumpTestSpec } from '@/learning/courses/jump';
import { buildLessons } from '@/learning/courses/lessons';
import type { CourseDef, LessonSpec, UnitDef } from '@/learning/courses/types';

/** Verbindet Kursdaten mit den vorhandenen Übungen (D-016) und baut Lektionen. */

const unitsCache = new Map<string, UnitDef[]>();
const lessonsCache = new Map<string, LessonSpec[]>();

/** Einheiten eines Kurses, deren Übung schon gebaut ist. */
export function availableUnits(course: CourseDef): UnitDef[] {
  const cached = unitsCache.get(course.id);
  if (cached) return cached;
  const units = course.units.filter((u) => hasExercise(u.exercise));
  unitsCache.set(course.id, units);
  return units;
}

/** Kurse mit mindestens einer verfügbaren Einheit. */
export function visibleCourses(): CourseDef[] {
  return COURSES.filter((c) => availableUnits(c).length > 0);
}

export function courseById(id: string): CourseDef | null {
  return COURSES.find((c) => c.id === id) ?? null;
}

export function unitIndex(course: CourseDef, slug: string): number {
  return availableUnits(course).findIndex((u) => u.slug === slug);
}

export function unitLessons(course: CourseDef, index: number): LessonSpec[] {
  const units = availableUnits(course);
  const unit = units[index];
  if (!unit) return [];
  const key = `${course.id}.${unit.slug}`;
  const cached = lessonsCache.get(key);
  if (cached) return cached;
  const lessons = buildLessons(units, index, exerciseLogic);
  lessonsCache.set(key, lessons);
  return lessons;
}

export function jumpTest(course: CourseDef, from: number, to: number): JumpTestSpec | null {
  return buildJumpTest(availableUnits(course), from, to, course.jump);
}
