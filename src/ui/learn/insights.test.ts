import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/data/db';
import { dayKey } from '@/learning/streak';
import { BREAK_MINUTES, breakHint, dailyMirror, lessonMirror } from './insights';

const DAY = 24 * 60 * 60 * 1000;

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
  localStorage.clear();
});

async function addResult(sessionId: number, at: number, score: number, lessonId = '1') {
  await db.lessonResults.add({
    at,
    day: dayKey(new Date(at)),
    sessionId,
    courseId: 'intervals',
    unitId: 'intervals/1',
    lessonId,
    title: 'Test',
    accuracy: score,
    score,
    medianRtMs: null,
    passed: score >= 0.8,
  });
}

describe('Fortschritts-Spiegel', () => {
  it('vergleicht mit dem ersten Versuch derselben Lektion', async () => {
    const now = Date.now();
    await addResult(1, now - 10 * DAY, 0.6);
    await addResult(2, now - 5 * DAY, 0.7);
    await addResult(3, now, 0.92);
    await addResult(4, now - 20 * DAY, 0.3, '2');
    const mirror = await lessonMirror({
      unitId: 'intervals/1',
      lessonId: '1',
      sessionId: 3,
      score: 0.92,
    });
    expect(mirror).toEqual({ kind: 'lesson', firstAt: now - 10 * DAY, first: 0.6, now: 0.92 });
  });

  it('schweigt beim ersten Versuch und ohne echte Verbesserung', async () => {
    const now = Date.now();
    await addResult(3, now, 0.9);
    expect(
      await lessonMirror({ unitId: 'intervals/1', lessonId: '1', sessionId: 3, score: 0.9 }),
    ).toBeNull();
    await addResult(1, now - DAY, 0.88);
    expect(
      await lessonMirror({ unitId: 'intervals/1', lessonId: '1', sessionId: 3, score: 0.9 }),
    ).toBeNull();
  });

  it('Tagestraining: erstes Training mit genug Fragen, mindestens eine Woche alt', async () => {
    const now = Date.now();
    const base = {
      type: 'daily' as const,
      courseId: null,
      unitId: null,
      lessonId: null,
      endedAt: null,
      durationMs: 60_000,
      correct: 0,
      passed: null,
    };
    await db.sessions.add({ ...base, startedAt: now - 30 * DAY, questions: 3, accuracy: 0.2 });
    await db.sessions.add({ ...base, startedAt: now - 20 * DAY, questions: 12, accuracy: 0.62 });
    const today = await db.sessions.add({ ...base, startedAt: now, questions: 12, accuracy: 0.9 });
    const mirror = await dailyMirror({ sessionId: today ?? null, accuracy: 0.9, now });
    expect(mirror?.first).toBe(0.62);
    expect(mirror?.now).toBe(0.9);
    expect(await dailyMirror({ sessionId: today ?? null, accuracy: 0.64, now })).toBeNull();
    expect(
      await dailyMirror({ sessionId: today ?? null, accuracy: 0.9, now: now - 15 * DAY }),
    ).toBeNull();
  });
});

describe('Pausen-Hinweis', () => {
  it('kommt ab 30 Minuten einmal am Tag', async () => {
    const now = new Date();
    const day = dayKey(now);
    await db.daily.put({
      day,
      seconds: (BREAK_MINUTES - 1) * 60,
      questions: 0,
      correct: 0,
      lessons: 1,
    });
    expect(await breakHint(now)).toBeNull();
    await db.daily.put({ day, seconds: 34 * 60 + 20, questions: 0, correct: 0, lessons: 2 });
    expect(await breakHint(now)).toBe(34);
    expect(await breakHint(now)).toBeNull();
  });
});
