import type { CourseDef } from '@/learning/courses/types';
import { absoluteCourse } from './absolute';
import { byEarCourse } from './by-ear';
import { chordsCourse } from './chords';
import { degreesCourse } from './degrees';
import { engineeringCourse } from './engineering';
import { examPrepCourse } from './exam-prep';
import { harmonyCourse } from './harmony';
import { intervalsCourse } from './intervals';
import { melodyCourse } from './melody';
import { pitchCourse } from './pitch';
import { polyphonyCourse } from './polyphony';
import { rhythmCourse } from './rhythm';
import { scalesCourse } from './scales';
import { singingCourse } from './singing';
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
  chordsCourse,
  scalesCourse,
  degreesCourse,
  harmonyCourse,
  byEarCourse,
  rhythmCourse,
  melodyCourse,
  singingCourse,
  examPrepCourse,
  polyphonyCourse,
  engineeringCourse,
];
