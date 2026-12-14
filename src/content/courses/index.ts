import type { CourseDef } from '@/learning/courses/types';
import { intervalsCourse } from './intervals';

/**
 * Alle Kurse in der Reihenfolge der Kursübersicht (KURSE.md, Abschnitt 2).
 * Weitere Kurse kommen mit ihren Phasen dazu.
 */
export const COURSES: readonly CourseDef[] = [intervalsCourse];
