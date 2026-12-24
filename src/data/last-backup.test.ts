import { afterEach, describe, expect, it } from 'vitest';
import { LAST_BACKUP_KEY, readLastBackup, writeLastBackup } from './last-backup';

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

  it('übergeht kaputte Werte', () => {
    for (const raw of ['', 'abc', '-5', '0', 'NaN', 'Infinity']) {
      localStorage.setItem(LAST_BACKUP_KEY, raw);
      expect(readLastBackup()).toBeNull();
    }
  });
});
