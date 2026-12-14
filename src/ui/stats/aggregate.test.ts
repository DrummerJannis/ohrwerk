import { describe, expect, it } from 'vitest';
import type { AttemptRecord, DailyRecord } from '@/data/db';
import { NO_HELPS } from '@/exercises/runner/session';
import { intervalTable, lastDays, totals } from './aggregate';

function day(d: string, seconds: number, questions = 0, correct = 0, lessons = 0): DailyRecord {
  return { day: d, seconds, questions, correct, lessons };
}

function attempt(item: string, correct: boolean, exercise = 'interval.identify'): AttemptRecord {
  return {
    at: 0,
    day: '2026-12-14',
    sessionId: 1,
    exercise,
    item,
    question: null,
    answer: null,
    correct,
    score: correct ? 1 : 0,
    rtMs: 1000,
    helps: NO_HELPS,
    confusion: null,
    retry: false,
  };
}

describe('Statistik', () => {
  it('füllt die letzten sieben Tage über den Monatswechsel auf', () => {
    const result = lastDays([day('2026-12-01', 600, 0, 0, 2), day('2026-11-28', 90)], '2026-12-02');
    expect(result.map((d) => d.day)).toEqual([
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
    expect(result.map((d) => d.minutes)).toEqual([0, 0, 2, 0, 0, 10, 0]);
    expect(result[5]?.lessons).toBe(2);
  });

  it('summiert alle Tage', () => {
    expect(totals([])).toEqual({
      minutes: 0,
      questions: 0,
      correct: 0,
      lessons: 0,
      accuracy: null,
    });
    const sum = totals([day('a', 120, 10, 8, 1), day('b', 60, 10, 4, 2)]);
    expect(sum).toEqual({ minutes: 3, questions: 20, correct: 12, lessons: 3, accuracy: 0.6 });
  });

  it('zählt Trefferquoten je Intervall und Richtung nur beim Erkennen', () => {
    const table = intervalTable([
      attempt('interval:r5:up', true),
      attempt('interval:r5:up', false),
      attempt('interval:r5:harmonic', true),
      attempt('interval:k3:down', true),
      attempt('intplay:r5:up', false, 'interval.play'),
      attempt('quatsch', true),
    ]);
    expect(table.get('r5')).toEqual({
      up: { asked: 2, correct: 1 },
      harmonic: { asked: 1, correct: 1 },
    });
    expect(table.get('k3')).toEqual({ down: { asked: 1, correct: 1 } });
    expect(table.size).toBe(2);
  });
});
