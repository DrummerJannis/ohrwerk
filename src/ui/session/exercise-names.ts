import type { StringKey } from '@/content/i18n';
import type { PracticeExercise } from '@/exercises/practice';

/** Anzeigename der Übungen beim freien Üben. */
export const EXERCISE_NAMES: Record<PracticeExercise, StringKey> = {
  'interval.identify': 'practice.exercises.identify',
  'interval.compare': 'practice.exercises.compare',
  'interval.play': 'practice.exercises.play',
  'interval.chain': 'practice.exercises.chain',
};
