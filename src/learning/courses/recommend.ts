import type { CourseState } from './progress';
import type { CourseId } from './types';

export interface CourseSnapshot {
  state: CourseState;
  /** Zeitpunkt der letzten Lektion in diesem Kurs (ms) oder null. */
  lastActivity: number | null;
}

export interface Recommendation {
  courseId: CourseId;
  unitIndex: number;
  lessonId: string;
  /** continue: im aktuellen Kurs weiter · catchUp: Kernkurs liegt zurück · start: erster Schritt. */
  reason: 'continue' | 'catchUp' | 'start';
}

function toRecommendation(
  snapshot: CourseSnapshot,
  reason: Recommendation['reason'],
): Recommendation | null {
  const index = snapshot.state.current;
  if (index === null) return null;
  const lessonId = snapshot.state.units[index]?.nextLesson;
  if (!lessonId) return null;
  return { courseId: snapshot.state.course.id, unitIndex: index, lessonId, reason };
}

/**
 * „Weiter lernen“: bleibt im zuletzt genutzten Kernkurs und holt einen Kernkurs nach vorn,
 * der mehr als einen Abschnitt hinter dem aktuellen liegt (KURSE.md, Abschnitt 1.3).
 * Zusatzkurse werden nie empfohlen.
 */
export function recommend(snapshots: readonly CourseSnapshot[]): Recommendation | null {
  // Nur Kurse, in denen gerade eine Lektion offen ist (nicht durch eine Voraussetzung gesperrt).
  const core = snapshots.filter(
    (s) =>
      s.state.course.core &&
      s.state.current !== null &&
      s.state.units[s.state.current]?.nextLesson != null,
  );
  if (core.length === 0) return null;

  const active = core
    .filter((s) => s.lastActivity !== null)
    .sort((a, b) => (b.lastActivity ?? 0) - (a.lastActivity ?? 0));
  const base = active[0];
  if (!base) {
    const first = core[0];
    return first ? toRecommendation(first, 'start') : null;
  }

  const behind = core
    .filter((s) => base.state.section - s.state.section > 1)
    .sort((a, b) => a.state.section - b.state.section);
  const catchUp = behind[0];
  if (catchUp) return toRecommendation(catchUp, 'catchUp');
  return toRecommendation(base, 'continue');
}

/** Warum „Weiter lernen“ nichts vorschlägt – damit die Startseite das Richtige sagt. */
export type NoRecommendation =
  /** Alle Kurse fertig, auch die Zusatzkurse. */
  | { kind: 'allDone' }
  /** Alle Kernkurse fertig; diese Zusatzkurse sind noch offen. */
  | { kind: 'coreDone'; extras: CourseId[] }
  /** Kernkurse offen, aber ihre nächste Einheit braucht erst etwas aus einem anderen Kurs. */
  | { kind: 'blocked' };

export function whyNoRecommendation(states: readonly CourseState[]): NoRecommendation {
  if (states.some((s) => s.course.core && s.current !== null)) return { kind: 'blocked' };
  const extras = states.filter((s) => !s.course.core && s.current !== null).map((s) => s.course.id);
  return extras.length > 0 ? { kind: 'coreDone', extras } : { kind: 'allDone' };
}
