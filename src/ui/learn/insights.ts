import { db } from '@/data/db';
import { collectMistakes, type Mistake } from '@/exercises/runner/mistakes';
import type { SessionState, SessionSummary } from '@/exercises/runner/session';
import { dayKey } from '@/learning/streak';

/**
 * Was das Lektionsende über die Zahlen hinaus zeigt (D-135): Fehler zum Nachhören, ein
 * Fortschritts-Spiegel (erster Versuch gegen heute) und einmal am Tag ein Pausen-Hinweis.
 */

/** Erster Versuch gegen heute, beides als Anteil 0–1. */
export interface ProgressMirror {
  kind: 'lesson' | 'daily';
  firstAt: number;
  first: number;
  now: number;
}

export type MirrorQuery = { kind: 'lesson'; unitId: string; lessonId: string } | { kind: 'daily' };

export interface SummaryExtras {
  mistakes: Mistake[];
  mirror: ProgressMirror | null;
  /** Übungsminuten heute, wenn der Pausen-Hinweis fällig ist. */
  breakMinutes: number | null;
}

export const NO_EXTRAS: SummaryExtras = { mistakes: [], mirror: null, breakMinutes: null };

/** Erst ab so viel Verbesserung lohnt der Spiegel – kleine Schwankungen sind kein Fortschritt. */
export const MIRROR_MIN_GAIN = 0.05;
/** Tagestraining: Das erste Training zählt erst, wenn es mindestens so viele Fragen hatte … */
const DAILY_MIN_QUESTIONS = 8;
/** … und mindestens eine Woche zurückliegt. */
const DAILY_MIN_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Ab so vielen Übungsminuten an einem Tag kommt einmal der Pausen-Hinweis. */
export const BREAK_MINUTES = 30;
const BREAK_KEY = 'ohrwerk.breakHint';

export async function lessonMirror(input: {
  unitId: string;
  lessonId: string;
  sessionId: number | null;
  score: number;
}): Promise<ProgressMirror | null> {
  const results = await db.lessonResults.where('unitId').equals(input.unitId).toArray();
  const first = results
    .filter((r) => r.lessonId === input.lessonId && r.sessionId !== input.sessionId)
    .sort((a, b) => a.at - b.at)[0];
  if (!first || input.score - first.score < MIRROR_MIN_GAIN) return null;
  return { kind: 'lesson', firstAt: first.at, first: first.score, now: input.score };
}

export async function dailyMirror(input: {
  sessionId: number | null;
  accuracy: number;
  now?: number;
}): Promise<ProgressMirror | null> {
  const now = input.now ?? Date.now();
  const sessions = await db.sessions.where('type').equals('daily').sortBy('startedAt');
  const first = sessions.find(
    (s) => s.id !== input.sessionId && s.questions >= DAILY_MIN_QUESTIONS && s.accuracy !== null,
  );
  if (first?.accuracy == null || now - first.startedAt < DAILY_MIN_AGE_MS) return null;
  if (input.accuracy - first.accuracy < MIRROR_MIN_GAIN) return null;
  return { kind: 'daily', firstAt: first.startedAt, first: first.accuracy, now: input.accuracy };
}

/**
 * Übungsminuten heute, wenn sie die Grenze erreichen und der Hinweis heute noch nicht kam.
 * Merkt sich das Zeigen gleich mit: Der Hinweis soll einmal ermutigen, nicht nerven.
 */
export async function breakHint(now = new Date()): Promise<number | null> {
  const day = dayKey(now);
  const minutes = Math.floor(((await db.daily.get(day))?.seconds ?? 0) / 60);
  if (minutes < BREAK_MINUTES) return null;
  try {
    if (localStorage.getItem(BREAK_KEY) === day) return null;
    localStorage.setItem(BREAK_KEY, day);
  } catch {
    // Ohne Speicher (privates Fenster): Dann kommt der Hinweis eben öfter.
  }
  return minutes;
}

/** Alles fürs Lektionsende; Fehler beim Lesen kosten nur die Extras, nie die Zusammenfassung. */
export async function summaryExtras(
  finished: { state: SessionState; summary: SessionSummary; sessionId: number | null },
  query: MirrorQuery | null,
): Promise<SummaryExtras> {
  const mistakes = collectMistakes(finished.state);
  const [mirror, breakMinutes] = await Promise.all([
    !query
      ? null
      : query.kind === 'lesson'
        ? lessonMirror({
            unitId: query.unitId,
            lessonId: query.lessonId,
            sessionId: finished.sessionId,
            score: finished.summary.score,
          }).catch(() => null)
        : dailyMirror({
            sessionId: finished.sessionId,
            accuracy: finished.summary.accuracy,
          }).catch(() => null),
    breakHint().catch(() => null),
  ]);
  return { mistakes, mirror, breakMinutes };
}
