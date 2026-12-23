import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { intervalsCourse } from '@/content/courses/intervals';
import { db } from '@/data/db';
import type { SessionSummary } from '@/exercises/runner/session';
import { exerciseLogic } from '@/exercises/registry';
import { MILESTONE_ID, unitItems } from '@/learning/courses/lessons';
import { newCard } from '@/learning/srs/srs';
import { availableUnits, jumpTest, unitLessons } from './catalog';
import { refreshGold } from './gold';
import { recordDailyTraining } from '@/data/repos';
import { dayMoment, markDayMomentSeen, saveJumpOutcome, saveLessonOutcome } from './record';

const units = availableUnits(intervalsCourse);

function summary(passed: boolean): SessionSummary {
  return {
    answered: 10,
    correct: passed ? 10 : 4,
    accuracy: passed ? 1 : 0.4,
    score: passed ? 1 : 0.4,
    fastCorrect: passed ? 5 : 2,
    tempoNeeded: null,
    passed,
    medianRtMs: 1200,
    fastShare: 0.5,
    retries: 0,
    retriesCorrect: 0,
    bestStreak: 0,
    perItem: {},
  };
}

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe('Lektionsergebnisse speichern', () => {
  it('trägt bestandene Lektionen ein und schließt die Einheit mit dem Meilenstein ab', async () => {
    const unit = units[0];
    const lessons = unitLessons(intervalsCourse, 0);
    const first = lessons[0];
    const milestone = lessons.find((l) => l.id === MILESTONE_ID);
    if (!unit || !first || !milestone) throw new Error('Testdaten fehlen');

    const failed = await saveLessonOutcome({
      course: intervalsCourse,
      unit,
      lesson: first,
      summary: summary(false),
      sessionId: 1,
      now: 1000,
    });
    expect(failed.unitCompleted).toBe(false);
    expect((await db.unitProgress.get(`intervals.${unit.slug}`))?.passed).toEqual([]);

    await saveLessonOutcome({
      course: intervalsCourse,
      unit,
      lesson: first,
      summary: summary(true),
      sessionId: 2,
      now: 2000,
    });
    const done = await saveLessonOutcome({
      course: intervalsCourse,
      unit,
      lesson: milestone,
      summary: summary(true),
      sessionId: 3,
      now: 3000,
    });
    expect(done.unitCompleted).toBe(true);
    const progress = await db.unitProgress.get(`intervals.${unit.slug}`);
    expect(progress?.passed).toEqual([first.id, MILESTONE_ID]);
    expect(progress?.completedAt).toBe(3000);
    expect(await db.lessonResults.count()).toBe(3);
    const day = await db.daily.toArray();
    expect(day[0]?.lessons).toBe(3);

    // Nochmal bestanden: Einheit war schon abgeschlossen.
    const again = await saveLessonOutcome({
      course: intervalsCourse,
      unit,
      lesson: milestone,
      summary: summary(true),
      sessionId: 4,
      now: 4000,
    });
    expect(again.unitCompleted).toBe(false);
  });

  it('schließt beim bestandenen Springen-Test alle Einheiten davor ab', async () => {
    const test = jumpTest(intervalsCourse, 0, 4);
    if (!test) throw new Error('Test fehlt');
    const failed = await saveJumpOutcome({
      course: intervalsCourse,
      units,
      test,
      summary: summary(false),
      sessionId: 1,
      title: 'Springen-Test',
      now: 1000,
    });
    expect(failed.unitCompleted).toBe(false);
    expect(await db.unitProgress.count()).toBe(0);

    const passed = await saveJumpOutcome({
      course: intervalsCourse,
      units,
      test,
      summary: summary(true),
      sessionId: 2,
      title: 'Springen-Test',
      now: 2000,
    });
    expect(passed.unitCompleted).toBe(true);
    const rows = await db.unitProgress.toArray();
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.skipped && r.completedAt === 2000)).toBe(true);
    const results = await db.lessonResults.toArray();
    expect(results.map((r) => r.lessonId)).toEqual(['springen', 'springen']);
    expect(results[1]?.unitId).toBe(`intervals.${units[4]?.slug ?? ''}`);
  });
});

describe('Gold', () => {
  async function completeUnit(slug: string) {
    await db.unitProgress.put({
      unitId: `intervals.${slug}`,
      courseId: 'intervals',
      passed: [MILESTONE_ID],
      completedAt: 1000,
      skipped: false,
      goldAt: null,
      updatedAt: 1000,
    });
  }

  async function masterItem(item: string, attempts = 10) {
    const exercise = units[0]?.exercise ?? 'interval.identify';
    const logic = exerciseLogic(exercise);
    const q = logic.example(item);
    await db.cards.put({
      ...newCard({ item, exercise, courseId: 'intervals', params: null }, 0),
      stability: 12,
    });
    for (let i = 0; i < attempts; i++) {
      await db.attempts.add({
        at: 2000 + i,
        day: '2026-12-14',
        sessionId: 1,
        exercise,
        item,
        question: q,
        answer: null,
        correct: true,
        score: 1,
        rtMs: 500,
        helps: { replays: 0, slower: 0, arpeggio: 0, reference: 0 },
        confusion: null,
        retry: false,
      });
    }
  }

  it('vergibt Gold erst, wenn jede Karte der Einheit gemeistert ist', async () => {
    const unit = units[0];
    if (!unit) throw new Error('Testdaten fehlen');
    await completeUnit(unit.slug);
    const items = unitItems(unit);
    const [first, ...rest] = items;
    if (!first) throw new Error('Einheit ohne Karten');
    for (const item of rest) await masterItem(item);
    // Eine Karte mit zu wenigen Versuchen: noch kein Gold.
    await masterItem(first, 3);
    expect(await refreshGold(5000)).toEqual([]);
    await masterItem(first, 10);
    expect(await refreshGold(6000)).toEqual([`intervals.${unit.slug}`]);
    expect((await db.unitProgress.get(`intervals.${unit.slug}`))?.goldAt).toBe(6000);
    // Schon vergoldet: nichts Neues.
    expect(await refreshGold(7000)).toEqual([]);
  });
});

describe('Lerntag-Moment', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('erste Lektion des Tages: Die Serie wächst, einmal am Tag', async () => {
    const today = new Date(2026, 11, 19, 15);
    await recordDailyTraining(new Date(2026, 11, 18, 15).getTime());
    expect(await dayMoment(2, new Date(2026, 11, 19, 8))).toBeNull();
    await recordDailyTraining(today.getTime());
    const moment = await dayMoment(2, today);
    expect(moment).toMatchObject({
      day: '2026-12-19',
      extended: true,
      from: 1,
      days: 2,
      goalReached: false,
      lessonsToday: 1,
      milestone: null,
      freezeEarned: false,
      savedYesterday: false,
      untilFreeze: 5,
    });
    expect(moment?.week.filter((d) => d.active).map((d) => d.day)).toEqual([
      '2026-12-18',
      '2026-12-19',
    ]);
    // Noch nicht gezeigt (z. B. „Nochmal“ ohne Klick): bleibt offen.
    expect((await dayMoment(2, today))?.extended).toBe(true);
    if (moment) markDayMomentSeen(moment);
    expect(await dayMoment(2, today)).toBeNull();
  });

  it('Tagesziel: eigener Moment bei der Lektion, die es erreicht', async () => {
    const today = new Date(2026, 11, 19, 15);
    await recordDailyTraining(today.getTime());
    const first = await dayMoment(2, today);
    if (first) markDayMomentSeen(first);
    await recordDailyTraining(today.getTime());
    const goal = await dayMoment(2, today);
    expect(goal).toMatchObject({ extended: false, goalReached: true, from: 1, days: 1 });
    if (goal) markDayMomentSeen(goal);
    await recordDailyTraining(today.getTime());
    expect(await dayMoment(2, today)).toBeNull();
  });

  it('Ziel 1: Serie und Tagesziel in einem Moment', async () => {
    const today = new Date(2026, 11, 19, 9);
    await recordDailyTraining(today.getTime());
    expect(await dayMoment(1, today)).toMatchObject({
      extended: true,
      goalReached: true,
      from: 0,
      days: 1,
    });
  });

  it('Meilenstein und verdienter Pausentag am siebten Tag', async () => {
    for (let day = 13; day <= 19; day++) {
      await recordDailyTraining(new Date(2026, 11, day, 12).getTime());
    }
    expect(await dayMoment(2, new Date(2026, 11, 19, 13))).toMatchObject({
      from: 6,
      days: 7,
      milestone: 7,
      freezeEarned: true,
      freezes: 1,
    });
  });

  it('meldet, dass gestern ein Pausentag die Serie gehalten hat', async () => {
    for (let day = 10; day <= 16; day++) {
      await recordDailyTraining(new Date(2026, 11, day, 12).getTime());
    }
    // Am 17. nichts, am 18. wieder.
    await recordDailyTraining(new Date(2026, 11, 18, 12).getTime());
    expect(await dayMoment(2, new Date(2026, 11, 18, 13))).toMatchObject({
      from: 7,
      days: 8,
      savedYesterday: true,
      freezes: 0,
    });
  });
});
