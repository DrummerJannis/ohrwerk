import { describe, expect, it } from 'vitest';
import {
  computeStreak,
  dayKey,
  FREEZE_EVERY,
  FREEZE_MAX,
  goalProgress,
  lastWeek,
  nextDay,
  previousDay,
  streakMilestone,
  weekdayOf,
} from './streak';

/** `count` Tage ab `from` (einschließlich). */
function run(from: string, count: number): string[] {
  const days = [from];
  while (days.length < count) days.push(nextDay(days[days.length - 1] ?? from));
  return days;
}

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
    expect(computeStreak(days, '2026-12-14')).toMatchObject({ days: 3, activeToday: true });
  });

  it('reißt erst, wenn auch heute nichts kommt', () => {
    expect(computeStreak(['2026-12-12', '2026-12-13'], '2026-12-14')).toMatchObject({
      days: 2,
      activeToday: false,
    });
    expect(computeStreak(['2026-12-12'], '2026-12-14')).toMatchObject({
      days: 0,
      activeToday: false,
    });
    expect(computeStreak([], '2026-12-14').days).toBe(0);
  });
});

describe('Pausentage', () => {
  it('kommen alle sieben Lerntage dazu, höchstens zwei', () => {
    expect(FREEZE_EVERY).toBe(7);
    expect(FREEZE_MAX).toBe(2);
    expect(computeStreak(run('2026-12-01', 6), '2026-12-06')).toMatchObject({
      freezes: 0,
      untilFreeze: 1,
    });
    expect(computeStreak(run('2026-12-01', 7), '2026-12-07')).toMatchObject({
      freezes: 1,
      untilFreeze: 7,
    });
    expect(computeStreak(run('2026-12-01', 21), '2026-12-21')).toMatchObject({
      days: 21,
      freezes: 2,
      untilFreeze: null,
    });
  });

  it('retten einen verpassten Tag: Die Serie hält, der Tag zählt nicht mit', () => {
    // 7 Tage gelernt, am 8. nicht, am 9. wieder.
    const days = [...run('2026-12-01', 7), '2026-12-09'];
    const streak = computeStreak(days, '2026-12-09');
    expect(streak).toMatchObject({ days: 8, activeToday: true, freezes: 0 });
    expect(streak.protectedDays).toEqual(['2026-12-08']);
    // Die Woche zeigt den geretteten Tag.
    const week = lastWeek(days, '2026-12-09', streak.protectedDays);
    expect(week.filter((d) => d.protected).map((d) => d.day)).toEqual(['2026-12-08']);
  });

  it('halten nach einer Lücke auch dann, wenn heute noch nichts passiert ist', () => {
    const streak = computeStreak(run('2026-12-01', 7), '2026-12-09');
    expect(streak).toMatchObject({ days: 7, activeToday: false, freezes: 0 });
    expect(streak.protectedDays).toEqual(['2026-12-08']);
  });

  it('reichen nicht für zu lange Lücken', () => {
    const days = [...run('2026-12-01', 7), '2026-12-11'];
    expect(computeStreak(days, '2026-12-11')).toMatchObject({ days: 1, protectedDays: [] });
  });

  it('gibt es ohne sieben Tage in Folge nicht', () => {
    const days = [...run('2026-12-01', 6), '2026-12-08'];
    expect(computeStreak(days, '2026-12-08')).toMatchObject({ days: 1, protectedDays: [] });
  });
});

describe('Meilensteine', () => {
  it('erkennt besondere Serienlängen', () => {
    expect([1, 2, 3, 7, 8, 14, 30, 100, 365, 730].map(streakMilestone)).toEqual([
      null,
      null,
      3,
      7,
      null,
      14,
      30,
      100,
      365,
      730,
    ]);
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
