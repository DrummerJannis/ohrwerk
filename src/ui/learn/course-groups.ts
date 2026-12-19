import type { StringKey } from '@/content/i18n';
import type { CourseId } from '@/learning/courses/types';

export interface CourseGroup {
  id: 'hear' | 'read' | 'apply' | 'extra';
  title: StringKey;
  text: StringKey;
  courses: readonly CourseId[];
}

/**
 * Die Kurse in vier Gruppen, damit die Übersicht auf dem Handy nicht eine lange Liste ist
 * (D-127). Innerhalb einer Gruppe gilt die Reihenfolge aus KURSE.md.
 */
export const COURSE_GROUPS: readonly CourseGroup[] = [
  {
    id: 'hear',
    title: 'learn.groups.hear.title',
    text: 'learn.groups.hear.text',
    courses: ['intervals', 'pitch', 'chords', 'scales', 'degrees', 'harmony'],
  },
  {
    id: 'read',
    title: 'learn.groups.read.title',
    text: 'learn.groups.read.text',
    courses: ['theory', 'rhythm'],
  },
  {
    id: 'apply',
    title: 'learn.groups.apply.title',
    text: 'learn.groups.apply.text',
    courses: ['by-ear', 'melody', 'singing', 'pruefung'],
  },
  {
    id: 'extra',
    title: 'learn.groups.extra.title',
    text: 'learn.groups.extra.text',
    courses: ['absolute', 'polyphony', 'engineering'],
  },
];

/** Die Gruppe eines Kurses. */
export function courseGroup(courseId: CourseId): CourseGroup | undefined {
  return COURSE_GROUPS.find((group) => group.courses.includes(courseId));
}
