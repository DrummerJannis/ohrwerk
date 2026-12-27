import { closeStaleSession, closeStaleSessions } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import { advance, progress, type SessionState } from '@/exercises/runner/session';
import { dayKey } from '@/learning/streak';

/**
 * Unterbrochene Sitzungen (D-163): Lektionen (auch Springen-Tests) und das Tagestraining merken
 * sich nach jeder Antwort ihren Stand. Schließt iOS die App unterwegs im Hintergrund oder wird die
 * Lektion beendet, geht es später an derselben Stelle weiter. Je ein Platz für Lektionen und fürs
 * Tagestraining. Gespeichert wird im localStorage: Der steht sofort, auch wenn die App gleich
 * danach geschlossen wird.
 */

/** So lange kann eine unterbrochene Lektion weitergehen (das Tagestraining nur am selben Tag). */
export const UNFINISHED_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Uhr ein wenig zurückgestellt (Zeitzone, Abgleich): bis dahin gilt der Stand noch. */
const CLOCK_SLACK_MS = 5 * 60 * 1000;

export type UnfinishedKind = 'lesson' | 'daily';

const STORAGE: Record<UnfinishedKind, string> = {
  lesson: 'ohrwerk.unfinished.lesson',
  daily: 'ohrwerk.unfinished.daily',
};

/** Wo eine Lektion im Kurs steht. */
export interface UnfinishedPlace {
  courseId: string;
  unitSlug: string;
  lessonId: string;
}

export interface UnfinishedSession {
  v: 1;
  /** Build, in dem der Stand entstand: Nur dieselbe Version setzt ihn fort. */
  build: string;
  kind: UnfinishedKind;
  /** Welche Sitzung: `kurs/einheit/lektion` bei Lektionen, der Tag beim Tagestraining. */
  key: string;
  /** Lektion im Kurs; null beim Tagestraining. */
  place: UnfinishedPlace | null;
  /** Datenbank-Sitzung des unterbrochenen Teils. Sie wird beim Weitermachen abgeschlossen. */
  sessionId: number | null;
  savedAt: number;
  state: SessionState;
}

export type UnfinishedInput = Omit<UnfinishedSession, 'v' | 'build'>;

/** Schlüssel einer Lektion (wie die Route `kurs/einheit/lektion`). */
export function lessonKey(place: UnfinishedPlace): string {
  return `${place.courseId}/${place.unitSlug}/${place.lessonId}`;
}

/** Schlüssel des Tagestrainings: der Tag, denn morgen ist anderes fällig. */
export function dailyKey(now: number): string {
  return dayKey(new Date(now));
}

/** Lässt sich dieser Stand fortsetzen? Mindestens eine Antwort, noch nicht fertig, stimmig. */
export function resumable(state: SessionState): boolean {
  return (
    state.phase !== 'done' &&
    state.slots.length > 0 &&
    state.slots.length === state.results.length &&
    state.pos >= 0 &&
    state.pos < state.slots.length &&
    state.results.some((result) => result !== null)
  );
}

/** Kennt diese Version alle Übungen und Karten des Stands? */
function knownTo(state: SessionState): boolean {
  try {
    return state.slots.every((slot) => {
      const part = state.spec.parts[slot.part];
      return part?.exercise === slot.exercise && exerciseLogic(slot.exercise).isItem(slot.q.item);
    });
  } catch {
    return false;
  }
}

/** Der Stand, an dem es weitergeht: Stand noch eine Rückmeldung, kommt gleich die nächste Frage. */
export function continueFrom(state: SessionState): SessionState {
  return state.phase === 'feedback' ? advance(state) : state;
}

export interface ResumePoint {
  /** Schon beantwortet (mit Wiederholungen, wie der Fortschrittsbalken). */
  answered: number;
  /** Die Frage, an der es weitergeht. */
  next: number;
  total: number;
  /** Alles beantwortet: Weitermachen zeigt gleich das Ergebnis. */
  complete: boolean;
}

export function resumePoint(record: UnfinishedSession): ResumePoint {
  const state = continueFrom(record.state);
  const { done, total } = progress(state);
  return {
    answered: done,
    next: Math.min(done + 1, total),
    total,
    complete: state.phase === 'done',
  };
}

function isPlace(value: unknown): value is UnfinishedPlace {
  if (typeof value !== 'object' || value === null) return false;
  const place = value as Partial<UnfinishedPlace>;
  return (
    typeof place.courseId === 'string' &&
    typeof place.unitSlug === 'string' &&
    typeof place.lessonId === 'string'
  );
}

function shaped(value: unknown): value is UnfinishedSession {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<UnfinishedSession>;
  const state = record.state as Partial<SessionState> | undefined;
  return (
    record.v === 1 &&
    typeof record.build === 'string' &&
    (record.kind === 'lesson' || record.kind === 'daily') &&
    typeof record.key === 'string' &&
    typeof record.savedAt === 'number' &&
    (record.sessionId === null || typeof record.sessionId === 'number') &&
    (record.place === null || isPlace(record.place)) &&
    typeof state === 'object' &&
    typeof state.spec === 'object' &&
    Array.isArray(state.spec.parts) &&
    Array.isArray(state.slots) &&
    Array.isArray(state.results) &&
    typeof state.pos === 'number' &&
    typeof state.phase === 'string'
  );
}

/** Prüft einen gespeicherten Eintrag; null, wenn er nicht (mehr) weitergehen kann. */
export function parseUnfinished(
  raw: string,
  kind: UnfinishedKind,
  now: number,
  build: string = __BUILD_ID__,
): UnfinishedSession | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!shaped(value) || value.kind !== kind || value.build !== build) return null;
  const age = now - value.savedAt;
  if (age < -CLOCK_SLACK_MS || age >= UNFINISHED_MAX_AGE_MS) return null;
  if (kind === 'daily' && value.key !== dailyKey(now)) return null;
  if (kind === 'lesson' && (value.place === null || value.key !== lessonKey(value.place))) {
    return null;
  }
  return resumable(value.state) && knownTo(value.state) ? value : null;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(kind: UnfinishedKind): string | null {
  try {
    return storage()?.getItem(STORAGE[kind]) ?? null;
  } catch {
    return null;
  }
}

/** Datenbank-Sitzung eines Eintrags, auch wenn er sonst nicht mehr taugt. */
function rawSessionId(raw: string): number | null {
  try {
    const value = JSON.parse(raw) as { sessionId?: unknown } | null;
    return typeof value?.sessionId === 'number' ? value.sessionId : null;
  } catch {
    return null;
  }
}

/** Der gespeicherte Stand, wenn er weitergehen kann (ändert nichts). */
export function readUnfinished(
  kind: UnfinishedKind,
  now: number = Date.now(),
): UnfinishedSession | null {
  const raw = readRaw(kind);
  return raw === null ? null : parseUnfinished(raw, kind, now);
}

/**
 * Speichert den Stand. Lag noch der Stand einer anderen Sitzung auf dem Platz, wird deren
 * Datenbank-Sitzung abgeschlossen (`replacing`: beim ersten Speichern einer Sitzung).
 */
export function saveUnfinished(record: UnfinishedInput, replacing = false): void {
  if (replacing) {
    const raw = readRaw(record.kind);
    const previous = raw === null ? null : rawSessionId(raw);
    if (previous !== null && previous !== record.sessionId) closeQuietly(previous);
  }
  const full: UnfinishedSession = { v: 1, build: __BUILD_ID__, ...record };
  try {
    storage()?.setItem(STORAGE[record.kind], JSON.stringify(full));
  } catch {
    // Speicher voll oder gesperrt (privates Surfen): Dann geht es später eben nicht weiter.
  }
}

/** Sitzung zu Ende: den Stand vergessen, wenn er zu ihr gehört. */
export function clearUnfinished(kind: UnfinishedKind, key: string): void {
  const raw = readRaw(kind);
  if (raw === null) return;
  try {
    const value = JSON.parse(raw) as { key?: unknown } | null;
    if (value?.key !== key) return;
  } catch {
    // Unlesbar: weg damit.
  }
  try {
    storage()?.removeItem(STORAGE[kind]);
  } catch {
    // Gesperrt: Beim nächsten Start räumt `tidyUnfinished` auf.
  }
}

function closeQuietly(sessionId: number): void {
  void closeStaleSession(sessionId).catch(() => undefined);
}

/**
 * Nicht weitermachen („Verwerfen“, „Von vorn beginnen“): Den Stand vergessen und die unterbrochene
 * Datenbank-Sitzung abschließen. Die Antworten bis dahin bleiben gezählt.
 */
export function discardUnfinished(kind: UnfinishedKind): void {
  const raw = readRaw(kind);
  if (raw === null) return;
  try {
    storage()?.removeItem(STORAGE[kind]);
  } catch {
    return;
  }
  const sessionId = rawSessionId(raw);
  if (sessionId !== null) closeQuietly(sessionId);
}

/**
 * Beim Start der App: Stände, die nicht mehr weitergehen können (zu alt, andere Version), samt
 * ihrer Sitzung abschließen; dann verwaiste Sitzungen ohne Stand (D-163).
 */
export async function tidyUnfinished(now: number = Date.now()): Promise<void> {
  for (const kind of ['lesson', 'daily'] as const) {
    const raw = readRaw(kind);
    if (raw !== null && parseUnfinished(raw, kind, now) === null) discardUnfinished(kind);
  }
  await closeStaleSessions(now);
}
