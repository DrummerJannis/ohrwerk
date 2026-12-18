import { describe, expect, it } from 'vitest';
import { EXAMS, EXAM_PARTS } from '@/content/exams';
import { exerciseLogic } from './registry';
import {
  answerCurrent,
  advance,
  createSession,
  NO_HELPS,
  type SessionState,
} from './runner/session';
import { examSequence, examSessionSpec } from './exam';
import {
  activeParts,
  EXAM_CONDITIONS,
  EXAM_PROFILES,
  examTimeLimitMs,
  formatGrade,
  formatPoints,
  gradeFor,
  maxPoints,
  partQuestions,
  scoreExam,
  shareForGrade,
  TRIAL_CONDITIONS,
  type ExamPart,
} from '@/learning/exam';

function runAll(state: SessionState, answer: (s: SessionState) => unknown): SessionState {
  let current = state;
  while (current.phase === 'question') {
    current = answerCurrent(current, exerciseLogic, answer(current), 1000, NO_HELPS);
    current = advance(current);
  }
  return current;
}

function solutionOf(state: SessionState): unknown {
  const slot = state.slots[state.pos];
  if (!slot) throw new Error('keine Frage');
  return exerciseLogic(slot.exercise).solution(slot.q);
}

describe('Notenschlüssel', () => {
  it('vergibt 4,0 ab 50 % und alle 5 % eine Stufe besser', () => {
    expect(gradeFor(1)).toBe(1.0);
    expect(gradeFor(0.95)).toBe(1.0);
    expect(gradeFor(0.949)).toBe(1.3);
    expect(gradeFor(0.8)).toBe(2.0);
    expect(gradeFor(0.65)).toBe(3.0);
    expect(gradeFor(0.5)).toBe(4.0);
    expect(gradeFor(0.499)).toBe(5.0);
    expect(gradeFor(0)).toBe(5.0);
  });

  it('formatiert Noten und Punkte deutsch', () => {
    expect(formatGrade(1)).toBe('1,0');
    expect(formatGrade(2.3)).toBe('2,3');
    expect(formatPoints(12.5)).toBe('12,5');
    expect(formatPoints(7)).toBe('7');
    expect(formatPoints(1 / 3)).toBe('0,3');
  });

  it('kennt die Mindestanteile je Note', () => {
    expect(shareForGrade(1.0)).toBe(0.95);
    expect(shareForGrade(3.3)).toBe(0.6);
    expect(shareForGrade(4.0)).toBe(0.5);
  });
});

describe.each(EXAM_PROFILES)('Prüfungsprofil %s', (profile) => {
  const exam = EXAMS[profile];

  it('hat eindeutige Teile mit gültigen Karten', () => {
    expect(new Set(exam.parts.map((p) => p.id)).size).toBe(exam.parts.length);
    for (const part of exam.parts) {
      const logic = exerciseLogic(part.exercise);
      expect(part.items.length).toBeGreaterThan(0);
      for (const item of part.items) expect(logic.isItem(item), item).toBe(true);
      expect(part.questions).toBeGreaterThan(0);
      expect(part.points).toBeGreaterThan(0);
    }
  });

  it('dauert eine realistische Zeit und gewichtet Diktate stark', () => {
    const minutes = examTimeLimitMs(exam.parts) / 60_000;
    expect(minutes).toBeGreaterThan(25);
    expect(minutes).toBeLessThan(45);
    const dictation = exam.parts.filter((p) => p.questions === 1).reduce((s, p) => s + p.points, 0);
    expect(dictation / maxPoints(exam.parts)).toBeGreaterThanOrEqual(0.4);
  });

  it('stellt die Fragen Teil für Teil und wertet richtige Lösungen mit 1,0', () => {
    const parts = activeParts(exam);
    for (const seed of [1, 2, 3]) {
      const spec = examSessionSpec(parts, {
        seed,
        voices: ['piano'],
        conditions: EXAM_CONDITIONS,
      });
      expect(spec.retryWrong).toBe(false);
      expect(spec.allowSlower).toBe(false);
      const state = createSession(spec, exerciseLogic);
      expect(state.slots).toHaveLength(partQuestions(parts));
      const order = state.slots.map((s) => s.part);
      expect(order).toEqual([...order].sort((a, b) => a - b));
      const done = runAll(state, solutionOf);
      const score = scoreExam(parts, done.slots, done.results);
      expect(score.share).toBeCloseTo(1);
      expect(score.grade).toBe(1.0);
      expect(score.passed).toBe(true);
      expect(score.points).toBeCloseTo(maxPoints(parts));
    }
  });

  it('lässt Teile mit Mikrofon weg, wenn gewünscht', () => {
    const mic = exam.parts.filter((p) => p.mic).map((p) => p.id);
    expect(mic).toEqual(['blattsingen']);
    const parts = activeParts(exam, mic);
    expect(parts.some((p) => p.mic)).toBe(false);
    expect(parts).toHaveLength(exam.parts.length - 1);
  });
});

describe('Prüfungsablauf', () => {
  const parts: ExamPart[] = [EXAM_PARTS.intervals, EXAM_PARTS.cadences, EXAM_PARTS.sightSinging];

  it('übernimmt Wiederholungen, Vorbereitungszeit und Namen je Teil', () => {
    const exam = examSessionSpec(parts, {
      seed: 5,
      voices: ['piano'],
      conditions: EXAM_CONDITIONS,
    });
    expect(exam.parts.map((p) => p.maxReplays)).toEqual([1, 2, 1]);
    expect(exam.parts.map((p) => p.label)).toEqual(['Intervalle', 'Kadenzen', 'Vom-Blatt-Singen']);
    expect(exam.parts[2]?.prepSeconds).toBe(60);
    const trial = examSessionSpec(parts, {
      seed: 5,
      voices: ['piano'],
      conditions: TRIAL_CONDITIONS,
    });
    expect(trial.parts.map((p) => p.maxReplays)).toEqual([2, 3, 2]);
  });

  it('plant deterministisch und ohne doppelte Karten in kurzen Teilen', () => {
    const a = examSequence(parts, 9);
    expect(examSequence(parts, 9)).toEqual(a);
    const intervals = a.filter((e) => e.part === 0).map((e) => e.item);
    expect(new Set(intervals).size).toBe(intervals.length);
    expect(a.filter((e) => e.part === 1)).toHaveLength(4);
  });

  it('zählt unbeantwortete Fragen mit null Punkten und wertet Teilpunkte', () => {
    const spec = examSessionSpec(parts, {
      seed: 3,
      voices: ['piano'],
      conditions: EXAM_CONDITIONS,
    });
    let state = createSession(spec, exerciseLogic);
    // Nur die zehn Intervalle beantworten, fünf richtig, dann ist die Zeit um.
    for (let i = 0; i < 10; i++) {
      const answer = i < 5 ? solutionOf(state) : '__falsch__';
      state = advance(answerCurrent(state, exerciseLogic, answer, 1000, NO_HELPS));
    }
    const score = scoreExam(parts, state.slots, state.results);
    expect(score.answered).toBe(10);
    expect(score.questions).toBe(15);
    expect(score.parts[0]).toMatchObject({ points: 5, max: 10, correct: 5, answered: 10 });
    expect(score.parts[1]).toMatchObject({ points: 0, max: 8, answered: 0 });
    expect(score.max).toBe(24);
    expect(score.share).toBeCloseTo(5 / 24);
    expect(score.grade).toBe(5.0);
    expect(score.passed).toBe(false);
  });

  it('rechnet das Zeitlimit aus den Teilen', () => {
    expect(examTimeLimitMs(parts)).toBe((10 * 20 + 4 * 30 + 150) * 1000);
  });
});
