import type { BaseQuestion, ExerciseId } from '../types';
import type { SessionState } from './session';

/** Ein Fehler aus einer Sitzung zum Nachhören (Fehler-Rückblick, D-135). */
export interface Mistake {
  exercise: ExerciseId;
  q: BaseQuestion;
  answer: unknown;
  /** Die Wiederholung derselben Frage war richtig. */
  fixed: boolean;
  /** Kein Fehler, sondern ein Treffer nach viel Hin und Her vor „Prüfen“ (D-137). */
  unsure: boolean;
}

/** Höchstens so viele Fehler im Rückblick: genug zum Nachhören, ohne die Seite zu fluten. */
export const MAX_MISTAKES = 6;
/** Dazu höchstens so viele unsichere Treffer (D-137). */
export const MAX_UNSURE = 3;

/**
 * Falsch beantwortete Fragen in der Reihenfolge der Sitzung, je Karte nur einmal. Wiederholungen
 * zählen nicht als eigener Fehler, sie zeigen aber, ob es beim zweiten Mal geklappt hat. Danach
 * die unsicheren Treffer: richtig, aber erst nach viel Hin und Her (D-137).
 */
export function collectMistakes(
  state: SessionState,
  limit = MAX_MISTAKES,
  unsureLimit = MAX_UNSURE,
): Mistake[] {
  const mistakes: Mistake[] = [];
  const seen = new Set<string>();
  state.slots.forEach((slot, index) => {
    const result = state.results[index];
    if (!result || result.evaluation.correct || slot.retryOf !== null) return;
    const key = `${slot.exercise}:${slot.q.item}`;
    if (seen.has(key) || mistakes.length >= limit) return;
    seen.add(key);
    const fixed = state.slots.some(
      (other, i) => other.retryOf === index && state.results[i]?.evaluation.correct === true,
    );
    mistakes.push({
      exercise: slot.exercise,
      q: slot.q,
      answer: result.answer,
      fixed,
      unsure: false,
    });
  });
  let unsure = 0;
  state.slots.forEach((slot, index) => {
    const result = state.results[index];
    if (!result?.evaluation.correct || result.decision?.certainty !== 'unsure') return;
    const key = `${slot.exercise}:${slot.q.item}`;
    if (slot.retryOf !== null || seen.has(key) || unsure >= unsureLimit) return;
    seen.add(key);
    unsure += 1;
    mistakes.push({
      exercise: slot.exercise,
      q: slot.q,
      answer: result.answer,
      fixed: false,
      unsure: true,
    });
  });
  return mistakes;
}
