import { describe, expect, it } from 'vitest';
import { masteryOf, unitIsGold, type MasteryAttempt } from './mastery';
import {
  DAY_MS,
  isDue,
  newCard,
  ratingFor,
  replayAttempts,
  retrievability,
  reviewCard,
  type ReplayAttempt,
} from './srs';

const T0 = new Date(2026, 11, 1, 10).getTime();
const day = (offset: number) => {
  const d = new Date(T0 + offset * DAY_MS);
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function card() {
  return newCard(
    { item: 'interval:r5:up', exercise: 'interval.identify', courseId: 'intervals', params: null },
    T0,
  );
}

describe('ratingFor', () => {
  const base = { correct: true, rtMs: 2000, thresholdMs: 3000, helps: 0, replays: 0 };
  it('bildet die Tabelle aus PLAN.md 7.2 ab', () => {
    expect(ratingFor({ ...base, correct: false })).toBe('again');
    expect(ratingFor({ ...base, rtMs: 3500 })).toBe('hard');
    expect(ratingFor({ ...base, helps: 3, replays: 3 })).toBe('hard');
    expect(ratingFor(base)).toBe('good');
    expect(ratingFor({ ...base, rtMs: 1200 })).toBe('easy');
    expect(ratingFor({ ...base, rtMs: 1200, helps: 1, replays: 1 })).toBe('good');
    // Ohne Schwelle (alte Daten) weder „schwer“ wegen Tempo noch „leicht“.
    expect(ratingFor({ ...base, rtMs: 9000, thresholdMs: null })).toBe('good');
    expect(ratingFor({ ...base, rtMs: 100, thresholdMs: null })).toBe('good');
  });
});

describe('reviewCard', () => {
  it('zählt nur die erste Abfrage pro Tag', () => {
    const first = reviewCard(card(), 'good', T0, day(0));
    expect(first.reps).toBe(1);
    expect(first.lastReviewDay).toBe(day(0));
    const again = reviewCard(first, 'again', T0 + 60_000, day(0));
    expect(again).toBe(first);
    const next = reviewCard(first, 'good', T0 + DAY_MS * 3, day(3));
    expect(next.reps).toBe(2);
    expect(next.stability).toBeGreaterThan(first.stability);
  });

  it('plant gute Antworten in die Zukunft und falsche früher', () => {
    const good = reviewCard(card(), 'good', T0, day(0));
    const bad = reviewCard(card(), 'again', T0, day(0));
    expect(good.due).toBeGreaterThan(T0);
    expect(bad.due).toBeLessThanOrEqual(good.due);
    expect(bad.stability).toBeLessThan(good.stability);
    expect(isDue(good, T0)).toBe(false);
    expect(isDue(good, good.due)).toBe(true);
    expect(isDue({ ...good, paused: true }, good.due)).toBe(false);
  });

  it('sinkende Abrufwahrscheinlichkeit über die Zeit', () => {
    const reviewed = reviewCard(card(), 'good', T0, day(0));
    expect(retrievability(card(), T0)).toBe(0);
    const soon = retrievability(reviewed, T0 + DAY_MS);
    const later = retrievability(reviewed, T0 + 20 * DAY_MS);
    expect(soon).toBeGreaterThan(later);
    expect(soon).toBeLessThanOrEqual(1);
  });

  it('Karten sind reine Daten', () => {
    const reviewed = reviewCard(card(), 'easy', T0, day(0));
    expect(JSON.parse(JSON.stringify(reviewed))).toEqual(reviewed);
  });

  it('übersteht einen ungültigen Gedächtniszustand (z. B. aus einer bearbeiteten Sicherung)', () => {
    const reviewed = reviewCard(card(), 'good', T0, day(0));
    const broken = { ...reviewed, difficulty: 0, stability: 0, lastReviewDay: null };
    const next = reviewCard(broken, 'good', T0 + DAY_MS * 2, day(2));
    expect(next.reps).toBe(reviewed.reps + 1);
    expect(next.difficulty).toBeGreaterThanOrEqual(1);
    expect(next.difficulty).toBeLessThanOrEqual(10);
    expect(next.stability).toBeGreaterThan(0);
    expect(Number.isFinite(next.due)).toBe(true);
  });
});

describe('replayAttempts', () => {
  it('baut Karten aus Versuchen nach, Wiederholungen und Mehrfachabfragen zählen nicht', () => {
    const attempts: ReplayAttempt[] = [
      {
        at: T0,
        day: day(0),
        exercise: 'interval.identify',
        item: 'interval:r5:up',
        correct: true,
        rtMs: 1000,
        helps: 0,
        replays: 0,
        retry: false,
      },
      {
        at: T0 + 1000,
        day: day(0),
        exercise: 'interval.identify',
        item: 'interval:r5:up',
        correct: false,
        rtMs: 1000,
        helps: 0,
        replays: 0,
        retry: false,
      },
      {
        at: T0 + 2000,
        day: day(0),
        exercise: 'interval.identify',
        item: 'interval:r4:up',
        correct: false,
        rtMs: 1000,
        helps: 0,
        replays: 0,
        retry: false,
      },
      {
        at: T0 + 3000,
        day: day(0),
        exercise: 'interval.identify',
        item: 'interval:r4:up',
        correct: true,
        rtMs: 1000,
        helps: 0,
        replays: 0,
        retry: true,
      },
      {
        at: T0 + 4 * DAY_MS,
        day: day(4),
        exercise: 'interval.identify',
        item: 'interval:r5:up',
        correct: true,
        rtMs: 1000,
        helps: 0,
        replays: 0,
        retry: false,
      },
    ];
    const cards = replayAttempts(attempts);
    expect([...cards.keys()].sort()).toEqual(['interval:r4:up', 'interval:r5:up']);
    expect(cards.get('interval:r5:up')?.reps).toBe(2);
    expect(cards.get('interval:r4:up')?.reps).toBe(1);
    expect(cards.get('interval:r4:up')?.introducedAt).toBe(T0 + 2000);
  });
});

describe('Meisterung', () => {
  const fast: MasteryAttempt = { correct: true, rtMs: 1000, thresholdMs: 3000 };
  const stable = { ...card(), stability: 9 };

  it('braucht Stabilität, Trefferquote und Tempo', () => {
    const ten = Array.from({ length: 10 }, () => fast);
    expect(masteryOf(stable, ten).mastered).toBe(true);
    expect(masteryOf({ ...stable, stability: 3 }, ten).mastered).toBe(false);
    expect(masteryOf(undefined, ten).mastered).toBe(false);
    const twoWrong = [...ten.slice(0, 8), { ...fast, correct: false }, { ...fast, correct: false }];
    expect(masteryOf(stable, twoWrong).accurate).toBe(false);
    const oneWrong = [...ten.slice(0, 9), { ...fast, correct: false }];
    expect(masteryOf(stable, oneWrong).mastered).toBe(true);
    const slow = ten.map((a) => ({ ...a, rtMs: 4000 }));
    expect(masteryOf(stable, slow).fast).toBe(false);
    expect(masteryOf(stable, ten.slice(0, 4)).accurate).toBe(false);
  });

  it('Gold nur, wenn alle Karten sitzen', () => {
    expect(unitIsGold(['a', 'b'], () => true)).toBe(true);
    expect(unitIsGold(['a', 'b'], (i) => i === 'a')).toBe(false);
    expect(unitIsGold([], () => true)).toBe(false);
  });
});
