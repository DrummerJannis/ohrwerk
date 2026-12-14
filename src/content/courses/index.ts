import type { CourseDef } from '@/learning/courses/types';
import { absoluteCourse } from './absolute';
import { intervalsCourse } from './intervals';
import { pitchCourse } from './pitch';
import { theoryCourse } from './theory';

/**
 * Alle Kurse in der Reihenfolge der Kursübersicht (KURSE.md, Abschnitt 2).
 * Weitere Kurse kommen mit ihren Phasen dazu.
 */
export const COURSES: readonly CourseDef[] = [
  intervalsCourse,
  pitchCourse,
  absoluteCourse,
  theoryCourse,
];
