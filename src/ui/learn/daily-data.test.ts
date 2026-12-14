import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { absoluteCourse } from '@/content/courses/absolute';
import { intervalsCourse } from '@/content/courses/intervals';
import { db } from '@/data/db';
import { recordAttempt } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import { createSession, partFor } from '@/exercises/runner/session';
import { unitItems } from '@/learning/courses/lessons';
import { availableUnits } from './catalog';
import { loadContrastPairs, loadDailyTraining } from './daily-data';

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
});
