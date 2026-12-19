import { describe, expect, it } from 'vitest';
import { computeStreak, dayKey, goalProgress, lastWeek, previousDay, weekdayOf } from './streak';

describe('Tage', () => {
  it('bildet Tageskennungen in Ortszeit', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 14, 0, 1))).toBe('2026-12-14');
  });

  it('rechnet über Monats-, Jahres- und Schaltjahresgrenzen zurück', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(previousDay('2028-03-01')).toBe('2028-02-29');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
    // Zeitumstellung Ende März und Ende Oktober.
    expect(previousDay('2026-03-30')).toBe('2026-03-29');
    expect(previousDay('2026-10-26')).toBe('2026-10-25');
  });
});

describe('Streak', () => {
  it('zählt Tage in Folge bis heute', () => {
    const days = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-10'];
    expect(computeStreak(days, '2026-12-14')).toEqual({ days: 3, activeToday: true });
  });

  it('reißt erst, wenn auch heute nichts kommt', () => {
    expect(computeStreak(['2026-12-12', '2026-12-13'], '2026-12-14')).toEqual({
      days: 2,
      activeToday: false,
    });
    expect(computeStreak(['2026-12-12'], '2026-12-14')).toEqual({ days: 0, activeToday: false });
    expect(computeStreak([], '2026-12-14').days).toBe(0);
  });
});

describe('Tagesziel', () => {
  it('meldet Fortschritt und Erreichen', () => {
    expect(goalProgress(1, 3)).toEqual({ done: 1, goal: 3, reached: false, ratio: 1 / 3 });
    expect(goalProgress(4, 3)).toMatchObject({ reached: true, ratio: 1 });
    expect(goalProgress(0, 0)).toMatchObject({ goal: 1, reached: false });
  });
});

describe('Woche', () => {
  it('liefert die letzten sieben Tage bis heute, über den Monatswechsel', () => {
    const week = lastWeek(['2026-02-27', '2026-03-02'], '2026-03-02');
    expect(week.map((d) => d.day)).toEqual([
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
    expect(week.filter((d) => d.active).map((d) => d.day)).toEqual(['2026-02-27', '2026-03-02']);
    expect(week.filter((d) => d.isToday).map((d) => d.day)).toEqual(['2026-03-02']);
  });

  it('kennt den Wochentag', () => {
    expect(weekdayOf('2026-12-19')).toBe(6);
    expect(weekdayOf('2026-12-21')).toBe(1);
  });
});
