/**
 * Auswahl fürs Tagestraining (D-130): Kurse lassen sich für heute abwählen, Themen
 * (Übungsarten) ganz herausnehmen. Leicht gehalten, damit die Startseite es mitzählen kann.
 */
export interface DailySelection {
  excludedCourses: readonly string[];
  excludedTopics: readonly string[];
}

/** Kommt diese Karte nach der Auswahl ins Tagestraining? (Karten ohne Kurs: Kurs-ID leer.) */
export function inDailySelection(
  card: { courseId: string | null; exercise: string },
  selection: DailySelection,
): boolean {
  return (
    !selection.excludedTopics.includes(card.exercise) &&
    !selection.excludedCourses.includes(card.courseId ?? '')
  );
}
