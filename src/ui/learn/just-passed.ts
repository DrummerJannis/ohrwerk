/**
 * Merkt sich für den Rückweg zum Kurspfad, welche Lektion gerade bestanden wurde (D-134): Ihr
 * Wegpunkt springt dort einmal sichtbar ein. Nur für diesen Tab und nur für kurze Zeit.
 */
const KEY = 'ohrwerk.justPassed';
const FRESH_MS = 10 * 60 * 1000;

export interface JustPassed {
  courseId: string;
  unitSlug: string;
  lessonId: string;
}

export function markJustPassed(entry: JustPassed, now = Date.now()): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...entry, at: now }));
  } catch {
    // Ohne Speicher eben ohne kleinen Auftritt.
  }
}

/** Die gerade bestandene Lektion dieses Kurses, falls frisch; sonst null. Liest nur. */
export function readJustPassed(courseId: string, now = Date.now()): JustPassed | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw === null) return null;
    const value = JSON.parse(raw) as Partial<JustPassed & { at: number }> | null;
    if (
      value?.courseId !== courseId ||
      typeof value.unitSlug !== 'string' ||
      typeof value.lessonId !== 'string' ||
      typeof value.at !== 'number' ||
      now - value.at > FRESH_MS
    ) {
      return null;
    }
    return { courseId, unitSlug: value.unitSlug, lessonId: value.lessonId };
  } catch {
    return null;
  }
}

export function clearJustPassed(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}
