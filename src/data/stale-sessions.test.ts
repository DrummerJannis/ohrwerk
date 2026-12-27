import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_HELPS } from '@/exercises/runner/session';
import { dayKey } from '@/learning/streak';
import { db } from './db';
import {
  closeStaleSession,
  closeStaleSessions,
  finishSession,
  MAX_SESSION_MS,
  recordAttempt,
  STALE_SESSION_IDLE_MS,
  startSession,
} from './repos';

const NOW = new Date(2026, 11, 14, 10, 0).getTime();
const TODAY = dayKey(new Date(NOW));

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

function attempt(sessionId: number, at: number, correct: boolean, retry = false) {
  return {
    at,
    sessionId,
    exercise: 'interval.identify' as const,
    item: 'interval:r5:up',
    question: { item: 'interval:r5:up', voice: 'piano' },
    answer: correct ? 'r5' : 'r4',
    correct,
    score: correct ? 1 : 0,
    rtMs: 1200,
    helps: NO_HELPS,
    confusion: null,
    retry,
  };
}

describe('Offene Sitzungen nachtragen (D-163)', () => {
  it('zählt die gespeicherten Antworten und die Zeit bis zur letzten Antwort', async () => {
    const id = await startSession({ type: 'lesson', courseId: 'intervals' }, NOW);
    await recordAttempt(attempt(id, NOW + 20_000, true));
    await recordAttempt(attempt(id, NOW + 50_000, false));
    // Die Wiederholung zählt wie bei finishSession nicht als eigene Frage.
    await recordAttempt(attempt(id, NOW + 80_000, true, true));

    expect(await closeStaleSession(id)).toBe(true);
    expect(await db.sessions.get(id)).toMatchObject({
      questions: 2,
      correct: 1,
      accuracy: 0.5,
      passed: null,
      endedAt: NOW + 80_000,
      durationMs: 80_000,
    });
    expect((await db.daily.get(TODAY))?.seconds).toBe(80);

    // Nur einmal: weder doppelte Zeit noch ein zweites Abschließen.
    expect(await closeStaleSession(id)).toBe(false);
    await finishSession(id, { questions: 9, correct: 9, accuracy: 1, passed: true }, NOW + 99_000);
    expect(await db.sessions.get(id)).toMatchObject({ questions: 2, durationMs: 80_000 });
    expect((await db.daily.get(TODAY))?.seconds).toBe(80);
  });

  it('lässt ordentlich beendete Sitzungen in Ruhe', async () => {
    const id = await startSession({ type: 'practice' }, NOW);
    await recordAttempt(attempt(id, NOW + 10_000, true));
    await finishSession(id, { questions: 1, correct: 1, accuracy: 1, passed: null }, NOW + 30_000);
    expect(await closeStaleSession(id)).toBe(false);
    expect(await db.sessions.get(id)).toMatchObject({ durationMs: 30_000, endedAt: NOW + 30_000 });
  });

  it('legt ohne Antworten keinen Übungstag an und begrenzt lange Sitzungen', async () => {
    const empty = await startSession({ type: 'lesson' }, NOW);
    expect(await closeStaleSession(empty)).toBe(true);
    expect(await db.sessions.get(empty)).toMatchObject({ questions: 0, durationMs: 0 });
    expect(await db.daily.get(TODAY)).toBeUndefined();

    const long = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(long, NOW + 3 * MAX_SESSION_MS, true));
    await closeStaleSession(long);
    expect((await db.sessions.get(long))?.durationMs).toBe(MAX_SESSION_MS);
  });

  it('schließt beim Start nur Sitzungen, in denen eine halbe Stunde nichts geschah', async () => {
    const quiet = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(quiet, NOW + 60_000, true));
    const recent = await startSession({ type: 'daily' }, NOW);
    const later = NOW + 60_000 + STALE_SESSION_IDLE_MS;
    await recordAttempt(attempt(recent, later - 5 * 60_000, true));
    const fresh = await startSession({ type: 'practice' }, later - 60_000);

    expect(await closeStaleSessions(later)).toBe(1);
    expect((await db.sessions.get(quiet))?.endedAt).toBe(NOW + 60_000);
    expect((await db.sessions.get(recent))?.endedAt).toBeNull();
    expect((await db.sessions.get(fresh))?.endedAt).toBeNull();
  });
});
