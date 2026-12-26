import { afterEach, describe, expect, it } from 'vitest';
import { dayKey } from '@/learning/streak';
import {
  BACKUP_DAYS,
  BACKUP_INTERVAL_DAYS,
  BACKUP_SNOOZE_DAYS,
  BACKUP_SNOOZE_KEY,
  backupReminder,
  practiceDays,
  readBackupSnooze,
  snoozeBackup,
} from './backup-reminder';

const DAY = 86_400_000;
// Mittags, damit Tage in jeder Zeitzone sauber zählen.
const NOW = new Date(2026, 11, 26, 12).getTime();
const day = (back: number) => dayKey(new Date(NOW - back * DAY));
const days = (...back: number[]) => back.map(day);

describe('Fortschritt sichern (D-149)', () => {
  afterEach(() => {
    localStorage.removeItem(BACKUP_SNOOZE_KEY);
  });

  it('erinnert ohne Backup erst, wenn es etwas zu sichern gibt', () => {
    expect(BACKUP_DAYS).toBe(5);
    expect(backupReminder([], null, null, NOW)).toBeNull();
    expect(backupReminder(days(1, 2, 3, 4), null, null, NOW)).toBeNull();
    expect(backupReminder(days(0, 1, 2, 3, 40), null, null, NOW)).toEqual({
      lastBackup: null,
      unsavedDays: 5,
    });
    // Derselbe Tag zählt einmal.
    expect(backupReminder(days(1, 1, 2, 2, 3), null, null, NOW)).toBeNull();
  });

  it('erinnert nach einem Backup erst nach einem Monat und mit neuen Übungstagen', () => {
    expect(BACKUP_INTERVAL_DAYS).toBe(30);
    const recent = NOW - 29 * DAY;
    const old = NOW - 31 * DAY;
    const lots = days(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
    expect(backupReminder(lots, recent, null, NOW)).toBeNull();
    expect(backupReminder(lots, old, null, NOW)).toEqual({ lastBackup: old, unsavedDays: 10 });
    // Nur was nach dem Tag des Backups geübt wurde, ist ungesichert.
    expect(backupReminder(days(31, 32, 33, 34, 35, 36, 0, 1), old, null, NOW)).toBeNull();
    expect(backupReminder(days(31, 30, 29, 1, 0), old, null, NOW)).toBeNull();
    expect(backupReminder(days(30, 29, 2, 1, 0), old, null, NOW)).toEqual({
      lastBackup: old,
      unsavedDays: 5,
    });
  });

  it('zählt in Kalendertagen, egal zu welcher Uhrzeit gesichert wurde', () => {
    const lots = (from: Date) =>
      [1, 2, 3, 4, 5].map((n) =>
        dayKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() - n, 12)),
      );
    // Spät abends gesichert, kurz nach Mitternacht 30 Tage später: fällig, obwohl erst
    // 29 Tage und eine Stunde vergangen sind.
    const savedLate = new Date(2026, 10, 26, 23, 30).getTime();
    const early = new Date(2026, 11, 26, 0, 30);
    expect(backupReminder(lots(early), savedLate, null, early.getTime())).not.toBeNull();
    // Früh morgens gesichert, spät abends 29 Tage später: noch nicht.
    const savedEarly = new Date(2026, 10, 27, 0, 30).getTime();
    const late = new Date(2026, 11, 26, 23, 30);
    expect(backupReminder(lots(late), savedEarly, null, late.getTime())).toBeNull();
    // „Später“ um 23:30: Am vierzehnten Tag danach ist sie schon morgens wieder da.
    const until = snoozeBackup(new Date(2026, 11, 12, 23, 30).getTime());
    expect(
      backupReminder(lots(early), null, until, new Date(2026, 11, 25, 23, 0).getTime()),
    ).toBeNull();
    expect(backupReminder(lots(early), null, until, early.getTime())).not.toBeNull();
  });

  it('zählt nur Tage, an denen wirklich geübt wurde', () => {
    const empty = { seconds: 0, questions: 0, correct: 0, lessons: 0 };
    expect(
      practiceDays([
        { ...empty, day: '2026-12-20' },
        { ...empty, day: '2026-12-21', seconds: 90 },
        { ...empty, day: '2026-12-22', questions: 4, correct: 3 },
        { ...empty, day: '2026-12-23', lessons: 1 },
      ]),
    ).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
  });

  it('schweigt nach „Später“ zwei Wochen lang', () => {
    expect(BACKUP_SNOOZE_DAYS).toBe(14);
    const lots = days(0, 1, 2, 3, 4, 5);
    expect(readBackupSnooze()).toBeNull();
    const until = snoozeBackup(NOW);
    expect(until).toBe(NOW + 14 * DAY);
    expect(readBackupSnooze()).toBe(until);
    expect(backupReminder(lots, null, until, NOW + 13 * DAY)).toBeNull();
    expect(backupReminder(lots, null, until, NOW + 14 * DAY)).not.toBeNull();
    for (const raw of ['', 'abc', '-5', '0', 'NaN', 'Infinity']) {
      localStorage.setItem(BACKUP_SNOOZE_KEY, raw);
      expect(readBackupSnooze()).toBeNull();
    }
  });
});
