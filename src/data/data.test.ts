import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_HELPS } from '@/exercises/runner/session';
import { dayKey } from '@/learning/streak';
import {
  BACKUP_FORMAT,
  backupFileName,
  BackupError,
  createBackup,
  parseBackup,
  restoreBackup,
} from './backup';
import { db, TABLES } from './db';
import {
  addMnemonic,
  deleteMnemonic,
  finishSession,
  MAX_SESSION_MS,
  recordAttempt,
  recordLessonResult,
  restoreMnemonicSeeds,
  startSession,
  updateMnemonic,
} from './repos';
import { MNEMONIC_SEEDS } from '@/content/mnemonics';

const NOW = new Date(2026, 11, 14, 10, 0).getTime();
const TODAY = dayKey(new Date(NOW));

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

function attempt(correct: boolean, sessionId: number, at = NOW) {
  return {
    at,
    sessionId,
    exercise: 'interval.identify',
    item: 'interval:r5:up',
    question: { item: 'interval:r5:up', voice: 'piano' },
    answer: correct ? 'r5' : 'r4',
    correct,
    score: correct ? 1 : 0,
    rtMs: 1200,
    helps: NO_HELPS,
    confusion: correct ? null : { expected: 'interval:r5:up', given: 'interval:r4:up' },
    retry: false,
  };
}

describe('Datenbank', () => {
  it('legt beim ersten Öffnen die Eselsbrücken an', async () => {
    expect(await db.mnemonics.count()).toBe(MNEMONIC_SEEDS.length);
    const first = await db.mnemonics.toCollection().first();
    expect(first).toMatchObject({ preinstalled: true, note: '' });
  });

  it('speichert Versuche und zählt sie in die Tagesstatistik', async () => {
    const id = await startSession({ type: 'lesson', courseId: 'intervals' }, NOW);
    await recordAttempt(attempt(true, id));
    await recordAttempt(attempt(false, id));
    expect(await db.attempts.where('sessionId').equals(id).count()).toBe(2);
    expect(await db.daily.get(TODAY)).toEqual({
      day: TODAY,
      seconds: 0,
      questions: 2,
      correct: 1,
      lessons: 0,
    });
  });

  it('schließt Sitzungen einmal ab und begrenzt die Übungszeit', async () => {
    const id = await startSession({ type: 'practice' }, NOW);
    await finishSession(
      id,
      { questions: 10, correct: 8, accuracy: 0.8, passed: null },
      NOW + 90_000,
    );
    await finishSession(id, { questions: 99, correct: 0, accuracy: 0, passed: null }, NOW + 99_000);
    expect(await db.sessions.get(id)).toMatchObject({ durationMs: 90_000, questions: 10 });
    expect((await db.daily.get(TODAY))?.seconds).toBe(90);

    const long = await startSession({ type: 'practice' }, NOW);
    await finishSession(
      long,
      { questions: 1, correct: 1, accuracy: 1, passed: null },
      NOW + 5 * MAX_SESSION_MS,
    );
    expect((await db.sessions.get(long))?.durationMs).toBe(MAX_SESSION_MS);
  });

  it('speichert Lektionsergebnis und Fortschritt gemeinsam', async () => {
    await recordLessonResult(
      {
        at: NOW,
        sessionId: 1,
        courseId: 'intervals',
        unitId: 'intervals.r8-r5-up',
        lessonId: '1',
        title: 'Kennenlernen',
        accuracy: 0.9,
        score: 0.9,
        medianRtMs: 1500,
        passed: true,
      },
      [
        {
          unitId: 'intervals.r8-r5-up',
          courseId: 'intervals',
          passed: ['1'],
          completedAt: null,
          skipped: false,
          goldAt: null,
          updatedAt: NOW,
        },
      ],
    );
    expect(await db.lessonResults.count()).toBe(1);
    expect((await db.unitProgress.get('intervals.r8-r5-up'))?.passed).toEqual(['1']);
    expect((await db.daily.get(TODAY))?.lessons).toBe(1);
  });

  it('verwaltet eigene Eselsbrücken und stellt vorinstallierte wieder her', async () => {
    const id = await addMnemonic(
      { interval: 'r4', direction: 'up', title: '  Mein Lied ', note: '' },
      NOW,
    );
    expect(await db.mnemonics.get(id)).toMatchObject({ title: 'Mein Lied', preinstalled: false });
    await updateMnemonic(id, { title: 'Anderes Lied', note: 'Refrain' });
    expect((await db.mnemonics.get(id))?.note).toBe('Refrain');

    const seeded = await db.mnemonics.filter((m) => m.preinstalled).first();
    if (seeded?.id === undefined) throw new Error('keine vorinstallierte Eselsbrücke');
    await deleteMnemonic(seeded.id);
    expect(await restoreMnemonicSeeds(NOW)).toBe(1);
    expect(await restoreMnemonicSeeds(NOW)).toBe(0);
    expect(await db.mnemonics.count()).toBe(MNEMONIC_SEEDS.length + 1);
  });
});

describe('Backup', () => {
  it('exportiert und stellt alle Daten wieder her', async () => {
    const id = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(true, id));
    await addMnemonic({ interval: 'g6', direction: 'up', title: 'Eigenes', note: '' }, NOW);
    const backup = await createBackup({ theme: 'light' }, '1.2.3');
    expect(backup).toMatchObject({ format: BACKUP_FORMAT, version: 1, schema: 1, app: '1.2.3' });
    expect(backup.data.attempts).toHaveLength(1);

    // Daten ändern, dann zurückspielen.
    await recordAttempt(attempt(false, id));
    await db.mnemonics.clear();
    const parsed = parseBackup(JSON.stringify(backup));
    await restoreBackup(parsed);
    expect(await db.attempts.count()).toBe(1);
    expect(await db.mnemonics.count()).toBe(MNEMONIC_SEEDS.length + 1);
    expect((await db.daily.get(TODAY))?.questions).toBe(1);
    expect(parsed.settings).toEqual({ theme: 'light' });
    for (const table of TABLES) expect(parsed.data[table]).toBeDefined();
  });

  it('lehnt ungültige Dateien mit verständlichem Grund ab', () => {
    expect(() => parseBackup('kein json')).toThrow(BackupError);
    expect(() => parseBackup('{"format":"anders"}')).toThrow('kein Ohrwerk-Backup');
    expect(() =>
      parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 99, schema: 1, data: {} })),
    ).toThrow('neueren Version');
    expect(() =>
      parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, schema: 1 })),
    ).toThrow('fehlen die Daten');
  });

  it('verwirft kaputte Zeilen und fehlende Tabellen', () => {
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 1,
        data: {
          daily: [{ day: TODAY, seconds: 1, questions: 2, lessons: 0 }, { day: 5 }, 'quatsch'],
        },
      }),
    );
    expect(parsed.data.daily).toHaveLength(1);
    expect(parsed.data.attempts).toEqual([]);
  });

  it('benennt Dateien nach dem Datum', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('ohrwerk-backup-2026-01-05.json');
  });
});
