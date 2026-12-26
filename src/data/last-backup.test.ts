import { afterEach, describe, expect, it } from 'vitest';
import {
  LAST_BACKUP_KEY,
  noteRestoredBackup,
  readLastBackup,
  writeLastBackup,
} from './last-backup';

describe('letztes Backup (D-138)', () => {
  afterEach(() => {
    localStorage.removeItem(LAST_BACKUP_KEY);
  });

  it('ist leer, solange hier noch kein Backup gespeichert wurde', () => {
    expect(readLastBackup()).toBeNull();
  });

  it('merkt sich den Zeitpunkt', () => {
    writeLastBackup(1_766_570_400_000);
    expect(readLastBackup()).toBe(1_766_570_400_000);
  });

  it('zählt ein ersetzendes Backup wie eines, das zu seinem Zeitpunkt gespeichert wurde (D-149)', () => {
    const now = Date.parse('2026-12-26T12:00:00Z');
    const made = Date.parse('2026-12-20T08:30:00Z');
    expect(noteRestoredBackup('2026-12-20T08:30:00.000Z', now)).toBe(made);
    expect(readLastBackup()).toBe(made);
    // Ein älteres als das letzte ändert nichts.
    expect(noteRestoredBackup('2026-11-01T08:00:00.000Z', now)).toBe(made);
    expect(readLastBackup()).toBe(made);
    // Eine falsch gehende Uhr am anderen Gerät zählt als jetzt.
    expect(noteRestoredBackup('2027-01-05T08:00:00.000Z', now)).toBe(now);
    // Ohne lesbaren Zeitpunkt bleibt es beim letzten.
    expect(noteRestoredBackup('', now + 1000)).toBe(now);
    expect(noteRestoredBackup('kein Datum', now + 1000)).toBe(now);
    localStorage.removeItem(LAST_BACKUP_KEY);
    expect(noteRestoredBackup('', now)).toBeNull();
  });

  it('übergeht kaputte Werte', () => {
    for (const raw of ['', 'abc', '-5', '0', 'NaN', 'Infinity']) {
      localStorage.setItem(LAST_BACKUP_KEY, raw);
      expect(readLastBackup()).toBeNull();
    }
  });
});
