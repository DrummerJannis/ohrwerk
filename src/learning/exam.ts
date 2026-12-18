import type { Slot, SlotResult } from '@/exercises/runner/session';
import type { ExerciseId, ItemKey, ParamValue } from '@/exercises/types';

/** Prüfungsprofil: klassische Aufnahmeprüfung oder Jazz/Pop. */
export type ExamProfile = 'klassik' | 'jazz';
export const EXAM_PROFILES: readonly ExamProfile[] = ['klassik', 'jazz'];

/** Ein Prüfungsteil, z. B. „Intervalle“ oder „Melodiediktat“. */
export interface ExamPart {
  /** Stabile Kennung innerhalb der Prüfung, z. B. `intervalle`. */
  id: string;
  title: string;
  exercise: ExerciseId;
  items: readonly ItemKey[];
  params?: Readonly<Record<string, ParamValue>>;
  questions: number;
  /** Erlaubte Wiederholungen je Frage nach dem ersten Abspielen. */
  replays: number;
  /** Bearbeitungszeit je Frage in Sekunden (zusammen ergibt das das Zeitlimit). */
  seconds: number;
  /** Punkte je Frage (Diktate zählen mehr als einzelne Intervalle). */
  points: number;
  /** Vorbereitungszeit vor dem Singen in Sekunden. */
  prepSeconds?: number;
  /** Braucht das Mikrofon; darf vor dem Start weggelassen werden. */
  mic?: boolean;
}

export interface ExamDef {
  id: string;
  profile: ExamProfile;
  title: string;
  parts: readonly ExamPart[];
}

/**
 * Bedingungen eines Durchgangs.
 * - Probelauf: Rückmeldung nach jeder Frage, kein Zeitlimit, eine Wiederholung mehr.
 * - Prüfung: keine Rückmeldung bis zum Ende, Zeitlimit, Wiederholungen wie angegeben.
 */
export interface ExamConditions {
  feedback: 'immediate' | 'end';
  timeLimit: boolean;
  extraReplays: number;
}

export const EXAM_CONDITIONS: ExamConditions = {
  feedback: 'end',
  timeLimit: true,
  extraReplays: 0,
};

export const TRIAL_CONDITIONS: ExamConditions = {
  feedback: 'immediate',
  timeLimit: false,
  extraReplays: 1,
};

/** Bestanden ab 50 % der Punkte (Note 4,0). */
export const EXAM_PASS = 0.5;

/**
 * Notenschlüssel wie an Hochschulen: 4,0 ab 50 %, dann alle 5 % eine Stufe besser,
 * 1,0 ab 95 %. Darunter 5,0 (nicht bestanden).
 */
export const GRADE_KEY: readonly { min: number; grade: number }[] = [
  { min: 0.95, grade: 1.0 },
  { min: 0.9, grade: 1.3 },
  { min: 0.85, grade: 1.7 },
  { min: 0.8, grade: 2.0 },
  { min: 0.75, grade: 2.3 },
  { min: 0.7, grade: 2.7 },
  { min: 0.65, grade: 3.0 },
  { min: 0.6, grade: 3.3 },
  { min: 0.55, grade: 3.7 },
  { min: 0.5, grade: 4.0 },
];

export const FAIL_GRADE = 5.0;

/** Prüfungslektionen im Kurs gelten ab Note 3,3 (60 %) als bestanden. */
export const EXAM_UNIT_PASS = 0.6;

export function gradeFor(share: number): number {
  return GRADE_KEY.find((step) => share >= step.min - 1e-9)?.grade ?? FAIL_GRADE;
}

/** Mindestanteil für eine Note (für „bestanden ab Note 3,3“). */
export function shareForGrade(grade: number): number {
  return GRADE_KEY.find((step) => step.grade >= grade - 1e-9)?.min ?? EXAM_PASS;
}

/** Note mit Komma, z. B. „2,3“. */
export function formatGrade(grade: number): string {
  return grade.toFixed(1).replace('.', ',');
}

/** Punkte mit höchstens einer Nachkommastelle, z. B. „12,5“. */
export function formatPoints(points: number): string {
  return (Math.round(points * 10) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 });
}

/** Teile ohne die weggelassenen (z. B. Singen ohne Mikrofon). */
export function activeParts(exam: ExamDef, skip: readonly string[] = []): ExamPart[] {
  return exam.parts.filter((p) => !skip.includes(p.id));
}

export function partQuestions(parts: readonly ExamPart[]): number {
  return parts.reduce((sum, p) => sum + p.questions, 0);
}

/** Zeitlimit der ganzen Prüfung in Millisekunden. */
export function examTimeLimitMs(parts: readonly ExamPart[]): number {
  return parts.reduce((sum, p) => sum + p.questions * p.seconds, 0) * 1000;
}

/** Zeitlimit in ganzen Minuten (mindestens eine). */
export function examMinutes(parts: readonly ExamPart[]): number {
  return Math.max(1, Math.round(examTimeLimitMs(parts) / 60_000));
}

export function maxPoints(parts: readonly ExamPart[]): number {
  return parts.reduce((sum, p) => sum + p.questions * p.points, 0);
}

export interface PartScore {
  id: string;
  title: string;
  questions: number;
  answered: number;
  correct: number;
  points: number;
  max: number;
}

export interface ExamScore {
  parts: PartScore[];
  points: number;
  max: number;
  /** Anteil der Punkte 0–1. */
  share: number;
  grade: number;
  passed: boolean;
  answered: number;
  questions: number;
}

/** Punkte einer Antwort: richtig voll, sonst Teilpunkte wie in den Lektionen. */
function answerShare(result: SlotResult): number {
  return result.evaluation.correct ? 1 : Math.min(1, Math.max(0, result.evaluation.score));
}

/**
 * Wertet eine Prüfung aus. Unbeantwortete Fragen (Zeit abgelaufen) zählen null Punkte.
 * `passAt` ist die Bestehensgrenze (Standard: 50 %).
 */
export function scoreExam(
  parts: readonly ExamPart[],
  slots: readonly Pick<Slot, 'part' | 'retryOf'>[],
  results: readonly (SlotResult | null)[],
  passAt = EXAM_PASS,
): ExamScore {
  const scores: PartScore[] = parts.map((p) => ({
    id: p.id,
    title: p.title,
    questions: 0,
    answered: 0,
    correct: 0,
    points: 0,
    max: 0,
  }));
  slots.forEach((slot, i) => {
    if (slot.retryOf !== null) return;
    const part = parts[slot.part];
    const score = scores[slot.part];
    if (!part || !score) return;
    score.questions += 1;
    score.max += part.points;
    const result = results[i];
    if (!result) return;
    score.answered += 1;
    if (result.evaluation.correct) score.correct += 1;
    score.points += part.points * answerShare(result);
  });
  const points = scores.reduce((sum, s) => sum + s.points, 0);
  const max = scores.reduce((sum, s) => sum + s.max, 0);
  const share = max > 0 ? points / max : 0;
  return {
    parts: scores,
    points,
    max,
    share,
    grade: gradeFor(share),
    passed: share >= passAt - 1e-9,
    answered: scores.reduce((sum, s) => sum + s.answered, 0),
    questions: scores.reduce((sum, s) => sum + s.questions, 0),
  };
}
