import { recordExam } from '@/data/repos';
import type { ExamProfile, ExamScore } from '@/learning/exam';

/** Speichert ein Prüfungsergebnis (freie Prüfung oder Kurslektion). */
export async function saveExam(input: {
  examId: string;
  profile: ExamProfile;
  title: string;
  score: ExamScore;
  passed: boolean;
  sessionId: number | null;
  timedOut: boolean;
  trial: boolean;
  startedAt: number;
  course?: { courseId: string; unitId: string; lessonId: string };
  now?: number;
}): Promise<void> {
  const now = input.now ?? Date.now();
  await recordExam({
    at: now,
    sessionId: input.sessionId ?? 0,
    examId: input.examId,
    profile: input.profile,
    title: input.title,
    courseId: input.course?.courseId ?? null,
    unitId: input.course?.unitId ?? null,
    lessonId: input.course?.lessonId ?? null,
    conditions: input.trial ? 'trial' : 'exam',
    share: input.score.share,
    grade: input.score.grade,
    passed: input.passed,
    timedOut: input.timedOut,
    durationMs: Math.max(0, now - input.startedAt),
    parts: input.score.parts,
  });
}
