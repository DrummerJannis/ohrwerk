import { describe, expect, it } from 'vitest';
import { NO_HELPS } from '@/exercises/runner/session';
import type { AttemptRecord, SessionRecord } from './db';
import { attemptsCsv, csvField, csvFileName } from './csv';

const AT = new Date(2026, 11, 18, 9, 5, 7).getTime();

function attempt(over: Partial<AttemptRecord>): AttemptRecord {
  return {
    at: AT,
    day: '2026-12-18',
    sessionId: 1,
    exercise: 'interval.identify',
    item: 'interval:k3:up',
    question: null,
    answer: null,
    correct: true,
    score: 1,
    rtMs: 1234.6,
    helps: NO_HELPS,
    confusion: null,
    retry: false,
    ...over,
  };
}

describe('CSV-Export', () => {
  it('maskiert Trenner, Anführungszeichen und Formeln', () => {
    expect(csvField('kleine Terz')).toBe('kleine Terz');
    expect(csvField('a;b')).toBe('"a;b"');
    expect(csvField('sagt "hallo"')).toBe('"sagt ""hallo"""');
    expect(csvField('=SUMME(A1)')).toBe("'=SUMME(A1)");
    expect(csvField('-5')).toBe("'-5");
    expect(csvField(0.75)).toBe('0,75');
    expect(csvField(null)).toBe('');
    expect(csvField(Number.NaN)).toBe('');
  });

  it('schreibt eine Zeile je Versuch, sortiert, mit Kopfzeile und BOM', () => {
    const sessions: SessionRecord[] = [
      {
        id: 1,
        type: 'lesson',
        courseId: 'intervals',
        unitId: null,
        lessonId: null,
        startedAt: AT,
        endedAt: AT,
        durationMs: 0,
        questions: 2,
        correct: 1,
        accuracy: 0.5,
        passed: true,
      },
    ];
    const csv = attemptsCsv(
      [
        attempt({
          at: AT + 1000,
          correct: false,
          score: 0.5,
          confusion: { expected: 'interval:k3:up', given: 'interval:g3:up' },
          helps: { ...NO_HELPS, replays: 2 },
          changes: 3,
          certainty: 'unsure',
        }),
        attempt({ sessionId: 9, rtMs: null, retry: true }),
      ],
      sessions,
      {
        exercise: (id) => (id === 'interval.identify' ? 'Intervalle bestimmen' : id),
        item: (item) => (item.includes('k3') ? 'kleine Terz ↑' : 'große Terz ↑'),
        course: (id) => (id === 'intervals' ? 'Intervalle' : id),
      },
    );
    expect(csv.startsWith('\uFEFFZeitpunkt;Tag;Übung;')).toBe(true);
    const lines = csv.slice(1).trimEnd().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      '2026-12-18 09:05:07;2026-12-18;Intervalle bestimmen;interval.identify;kleine Terz ↑;interval:k3:up;ja;1;;ja;0;0;0;0;;9;;;;',
    );
    expect(lines[2]).toBe(
      '2026-12-18 09:05:08;2026-12-18;Intervalle bestimmen;interval.identify;kleine Terz ↑;interval:k3:up;nein;0,5;1235;nein;2;0;0;0;große Terz ↑;1;lesson;Intervalle;3;unsicher',
    );
    expect(csvFileName(new Date(2026, 0, 5))).toBe('ohrwerk-versuche-2026-01-05.csv');
  });
});
