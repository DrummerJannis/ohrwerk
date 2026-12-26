/**
 * Fortschritt sichern (D-149): Ohrwerk hat keinen Server, alles liegt im Browser dieses Geräts.
 * Ein Backup als Datei bewahrt den Fortschritt, wenn das Gerät verloren geht oder der Browser
 * aufräumt (Safari löscht die Daten einer nicht installierten Web-App nach einigen Tagen ohne
 * Nutzung). Die Startseite erinnert ruhig daran, sobald sich seit dem letzten Backup genug
 * angesammelt hat. „Später“ hält die Erinnerung eine Weile zurück. Beides gehört zum Gerät und
 * liegt in localStorage, nicht in der Datenbank (wie das letzte Backup selbst, D-138).
 */

import { dayKey } from '@/learning/streak';
import type { DailyRecord } from './db';

/** So viele Übungstage ohne Backup, bevor Ohrwerk erinnert. */
export const BACKUP_DAYS = 5;

/** Nach einem Backup erinnert Ohrwerk frühestens nach so vielen Tagen wieder. */
export const BACKUP_INTERVAL_DAYS = 30;

/** „Später“ hält die Erinnerung so viele Tage zurück. */
export const BACKUP_SNOOZE_DAYS = 14;

export const BACKUP_SNOOZE_KEY = 'ohrwerk.backupSnooze';

const DAY_MS = 86_400_000;

/** Was die Erinnerung sagt: wann zuletzt gesichert und wie viel seitdem dazukam. */
export interface BackupReminder {
  /** Letztes Backup auf diesem Gerät (ms) oder null, wenn hier noch keins gespeichert wurde. */
  lastBackup: number | null;
  /** Übungstage nach dem Tag des letzten Backups; ohne Backup alle. */
  unsavedDays: number;
}

/** Mittag des Kalendertags von `at` (ms). */
function noonOf(at: number): number {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime();
}

/** Ganze Kalendertage von `from` bis `to`, auch über die Zeitumstellung hinweg. */
function calendarDays(from: number, to: number): number {
  return Math.round((noonOf(to) - noonOf(from)) / DAY_MS);
}

/** Tage, an denen geübt wurde: mit Übungszeit, Fragen oder Lektionen. */
export function practiceDays(records: readonly DailyRecord[]): string[] {
  return records
    .filter((record) => record.seconds > 0 || record.questions > 0 || record.lessons > 0)
    .map((record) => record.day);
}

/**
 * Ist eine Erinnerung fällig? `practiceDays` sind die Tage mit Übungszeit oder Lektionen
 * ('JJJJ-MM-TT'). Fällig, wenn mindestens {@link BACKUP_DAYS} davon nach dem Tag des letzten
 * Backups liegen und dieses fehlt oder mindestens {@link BACKUP_INTERVAL_DAYS} Kalendertage
 * zurückliegt. Nach „Später“ schweigt sie bis zum Kalendertag von `snoozedUntil`. Kalendertage
 * statt Stunden: So hängt nichts davon ab, zu welcher Uhrzeit gesichert wurde.
 */
export function backupReminder(
  practiceDays: readonly string[],
  lastBackup: number | null,
  snoozedUntil: number | null,
  now: number,
): BackupReminder | null {
  if (snoozedUntil !== null && calendarDays(now, snoozedUntil) > 0) return null;
  if (lastBackup !== null && calendarDays(lastBackup, now) < BACKUP_INTERVAL_DAYS) return null;
  const since = lastBackup === null ? null : dayKey(new Date(lastBackup));
  const unsavedDays = new Set(practiceDays.filter((day) => since === null || day > since)).size;
  return unsavedDays >= BACKUP_DAYS ? { lastBackup, unsavedDays } : null;
}

/** Bis wann „Später“ die Erinnerung zurückhält (ms) oder null. */
export function readBackupSnooze(): number | null {
  try {
    const raw = localStorage.getItem(BACKUP_SNOOZE_KEY);
    if (raw === null) return null;
    const until = Number(raw);
    return Number.isFinite(until) && until > 0 ? until : null;
  } catch {
    return null;
  }
}

/** „Später“: Die Erinnerung schweigt {@link BACKUP_SNOOZE_DAYS} Tage. Gibt das Ende zurück. */
export function snoozeBackup(now: number): number {
  const until = now + BACKUP_SNOOZE_DAYS * DAY_MS;
  try {
    localStorage.setItem(BACKUP_SNOOZE_KEY, String(until));
  } catch {
    // Ohne Speicher (z. B. beim privaten Surfen) schweigt sie nur bis zum Neuladen.
  }
  return until;
}
