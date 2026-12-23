import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { absoluteCourse } from '@/content/courses/absolute';
import { theoryCourse } from '@/content/courses/theory';
import { intervalsCourse } from '@/content/courses/intervals';
import { singingCourse } from '@/content/courses/singing';
import { db } from '@/data/db';
import { recordAttempt } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import { createSession, partFor } from '@/exercises/runner/session';
import { unitItems } from '@/learning/courses/lessons';
import { availableUnits } from './catalog';
import {
  buildDailyTraining,
  loadContrastPairs,
  loadDailySource,
  loadDailyTraining,
} from './daily-data';

const NOW = new Date(2026, 11, 14, 12).getTime();
const DAY = 24 * 60 * 60 * 1000;
const HELPS = { replays: 0, slower: 0, arpeggio: 0, reference: 0 };

async function learn(
  courseId: string,
  exercise: string,
  items: readonly string[],
  at: number,
  wrong?: { expected: string; given: string },
) {
  const logic = exerciseLogic(exercise);
  for (const item of items) {
    const confusion = wrong?.expected === item ? wrong : null;
    await recordAttempt(
      {
        at,
        sessionId: 1,
        exercise,
        item,
        question: logic.example(item),
        answer: null,
        correct: confusion === null,
        score: confusion === null ? 1 : 0,
        rtMs: 1500,
        helps: HELPS,
        confusion,
        retry: false,
      },
      { rating: confusion ? 'again' : 'good', create: true, courseId, params: null },
    );
  }
}

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

describe('Tagestraining aus der Datenbank', () => {
  it('ohne Lernkarten gibt es kein Training', async () => {
    const training = await loadDailyTraining({
      minutes: 15,
      defaultVoice: 'piano',
      now: NOW,
      seed: 1,
    });
    expect(training.spec).toBeNull();
    expect(training.cards).toBe(0);
  });

  it('fragt fällige Karten ab und übernimmt Lage und Klang der Einheit', async () => {
    const intervalUnit = availableUnits(intervalsCourse)[0];
    const absUnit = availableUnits(absoluteCourse)[0];
    if (!intervalUnit || !absUnit) throw new Error('Testdaten fehlen');
    const intervalItems = unitItems(intervalUnit);
    const absItems = unitItems(absUnit);
    const [expected, given] = absItems;
    if (!expected || !given) throw new Error('Testdaten fehlen');
    await learn('intervals', intervalUnit.exercise, intervalItems, NOW - 10 * DAY);
    for (let i = 0; i < 3; i++) {
      await learn('absolute', absUnit.exercise, absItems, NOW - (5 - i) * DAY, {
        expected,
        given,
      });
    }

    const training = await loadDailyTraining({
      minutes: 15,
      defaultVoice: 'epiano',
      now: NOW,
      seed: 42,
    });
    const spec = training.spec;
    if (!spec) throw new Error('kein Training');
    expect(training.cards).toBe(intervalItems.length + absItems.length);
    expect(training.plan.dueTotal).toBeGreaterThan(0);

    const absPart = spec.parts.find((p) => p.exercise === absUnit.exercise);
    expect(absPart?.config.register).toBe('narrow');
    expect(absPart?.config.voices).toEqual(['piano']);
    const intervalPart = spec.parts.find((p) => p.exercise === intervalUnit.exercise);
    expect(intervalPart?.config.voices).toEqual(['epiano']);

    // Die Sitzung lässt sich so starten, und jede Frage gehört zu ihrem Teil.
    const state = createSession(spec, exerciseLogic);
    expect(state.slots).toHaveLength(spec.sequence?.length ?? 0);
    for (const slot of state.slots) {
      expect(partFor(state, slot).config.items).toContain(slot.q.item);
    }

    // Die wiederholte Verwechslung wird zum Kontrast-Paar.
    const pairs = await loadContrastPairs(NOW);
    expect(pairs[0]).toMatchObject({
      a: [expected, given].sort()[0],
      b: [expected, given].sort()[1],
    });
    expect(training.plan.counts.contrast).toBeGreaterThan(0);
  });

  it('nimmt Gesangskarten nur mit, wenn „Singen im Tagestraining“ an ist', async () => {
    const intervalUnit = availableUnits(intervalsCourse)[0];
    const singUnit = availableUnits(singingCourse).find((u) => u.slug === 'fuenftonraum');
    if (!intervalUnit || !singUnit) throw new Error('Testdaten fehlen');
    await learn('intervals', intervalUnit.exercise, unitItems(intervalUnit), NOW - 10 * DAY);
    await learn('singing', singUnit.exercise, unitItems(singUnit), NOW - 10 * DAY);
    const base = { minutes: 15, defaultVoice: 'piano', now: NOW, seed: 7 } as const;

    const withSinging = await loadDailyTraining(base);
    expect(withSinging.spec?.parts.map((p) => p.exercise)).toContain('sing.match');

    const without = await loadDailyTraining({ ...base, singing: false });
    expect(without.cards).toBe(unitItems(intervalUnit).length);
    expect(without.spec?.parts.map((p) => p.exercise)).not.toContain('sing.match');
    expect(without.spec?.parts.length).toBeGreaterThan(0);
  });

  it('lässt abgewählte Kurse und herausgenommene Themen weg und zählt sie für die Auswahl', async () => {
    const intervalUnit = availableUnits(intervalsCourse)[0];
    const absUnit = availableUnits(absoluteCourse)[0];
    const rhythmUnit = availableUnits(theoryCourse).find((u) => u.exercise === 'theory.rhythm');
    if (!intervalUnit || !absUnit || !rhythmUnit) throw new Error('Testdaten fehlen');
    await learn('intervals', intervalUnit.exercise, unitItems(intervalUnit), NOW - 10 * DAY);
    await learn('absolute', absUnit.exercise, unitItems(absUnit), NOW - 10 * DAY);
    await learn('theory', 'theory.rhythm', unitItems(rhythmUnit), NOW - 10 * DAY);
    const source = await loadDailySource(NOW);
    const base = { minutes: 15, defaultVoice: 'piano', now: NOW, seed: 3 } as const;
    const exercises = (training: ReturnType<typeof buildDailyTraining>) =>
      new Set(training.spec?.parts.map((p) => p.exercise));

    const all = buildDailyTraining(source, base);
    expect(exercises(all)).toEqual(
      new Set([intervalUnit.exercise, absUnit.exercise, 'theory.rhythm']),
    );
    expect(all.excludedTopics).toEqual([]);

    const chosen = buildDailyTraining(source, {
      ...base,
      excludedCourses: ['absolute'],
      excludedTopics: ['theory.rhythm'],
    });
    expect(exercises(chosen)).toEqual(new Set([intervalUnit.exercise]));
    expect(chosen.cards).toBe(unitItems(intervalUnit).length);
    expect(chosen.available).toBe(all.available);
    // Kurse in Kursreihenfolge; Musiklehre hat nur Notenwerte und taucht deshalb nicht auf.
    expect(chosen.courses).toEqual([
      { id: 'intervals', cards: unitItems(intervalUnit).length, included: true },
      { id: 'absolute', cards: unitItems(absUnit).length, included: false },
    ]);
    expect(chosen.excludedTopics).toEqual([
      { exercise: 'theory.rhythm', cards: unitItems(rhythmUnit).length },
    ]);

    const nothing = buildDailyTraining(source, {
      ...base,
      excludedCourses: ['intervals', 'absolute', 'theory'],
    });
    expect(nothing.spec).toBeNull();
    expect(nothing.available).toBe(all.available);
  });
});

describe('Klangfarben im Tagestraining', () => {
  const card = (item: string, stability: number) => ({
    item,
    exercise: 'interval.identify',
    courseId: 'intervals',
    params: null,
    introducedAt: NOW - 90 * DAY,
    due: NOW - DAY,
    stability,
    difficulty: 5,
    scheduledDays: Math.round(stability),
    reps: 8,
    lapses: 0,
    state: 'review' as const,
    lastReview: NOW - 30 * DAY,
    lastReviewDay: '2026-11-14',
    paused: false,
  });
  const items = ['interval:r5:up', 'interval:r8:up', 'interval:r4:up', 'interval:g3:up'];
  const build = (stability: number) =>
    buildDailyTraining(
      { cards: items.map((item) => card(item, stability)), attempts: [] },
      { minutes: 10, defaultVoice: 'piano', now: NOW, seed: 3 },
    );

  it('sichere Karten klingen auch nach E-Piano und Orgel', () => {
    const training = build(40);
    expect(training.variety).toBe(true);
    const voices = new Set(training.spec?.parts.flatMap((p) => p.config.voices));
    expect([...voices].sort()).toEqual(['epiano', 'organ', 'piano']);
  });

  it('wackelige Karten bleiben beim gewohnten Klang', () => {
    const training = build(4);
    expect(training.variety).toBe(false);
    const voices = new Set(training.spec?.parts.flatMap((p) => p.config.voices));
    expect([...voices]).toEqual(['piano']);
  });
});
