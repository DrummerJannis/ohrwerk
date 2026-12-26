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
import { Dexie } from 'dexie';
import { mergeBackup, mergeProgress, mergeSongProgress, pickCard } from './merge';
import { BACKUP_SCHEMA, db, DB_NAME, DB_VERSION, TABLES } from './db';
import {
  addMeasurement,
  addMnemonic,
  deleteCustomExercise,
  deleteMnemonic,
  markCustomExerciseUsed,
  saveCustomExercise,
  markGold,
  recordDailyTraining,
  setCardPaused,
  finishSession,
  finishSongRound,
  MAX_SESSION_MS,
  recordAttempt,
  recordPracticeTime,
  recordLessonResult,
  recordSongRun,
  recordSongSing,
  noteSongLine,
  restoreMnemonicSeeds,
  saveSongResume,
  startSession,
  updateMnemonic,
} from './repos';
import { MNEMONIC_SEEDS } from '@/content/mnemonics';
import {
  addRecording,
  deleteRecording,
  markRecordingOpened,
  recordingFile,
  recordingsByRecent,
  updateRecording,
} from './recordings';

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

  it('legt eigene Übungen an, ändert, markiert und löscht sie', async () => {
    const input = {
      name: '  Mein Mix ',
      units: ['intervals.oktave-quinte'],
      excluded: ['int:r8:down'],
      parts: [{ exercise: 'interval.identify', items: ['int:r5:up'] }],
      questions: 20,
      maxReplays: null,
      retryWrong: true,
      voices: ['piano' as const],
      register: 'normal' as const,
    };
    const id = await saveCustomExercise(input, null, NOW);
    expect(await db.customExercises.get(id)).toMatchObject({
      name: 'Mein Mix',
      createdAt: NOW,
      updatedAt: NOW,
      lastUsedAt: null,
    });
    await saveCustomExercise({ ...input, name: 'Neu', questions: 10 }, id, NOW + 5);
    expect(await db.customExercises.get(id)).toMatchObject({
      name: 'Neu',
      questions: 10,
      createdAt: NOW,
      updatedAt: NOW + 5,
    });
    await markCustomExerciseUsed(id, NOW + 9);
    expect((await db.customExercises.get(id))?.lastUsedAt).toBe(NOW + 9);
    await deleteCustomExercise(id);
    await expect(saveCustomExercise(input, id, NOW)).rejects.toThrow('gibt es nicht mehr');
    expect(await db.customExercises.count()).toBe(0);
  });
});

describe('Lernkarten', () => {
  const lesson = {
    rating: 'good' as const,
    create: true,
    courseId: 'intervals',
    params: { direction: 'up' },
  };

  it('legt Karten in Lektionen an und zählt nur die erste Abfrage pro Tag', async () => {
    const id = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(true, id), lesson);
    await recordAttempt(attempt(false, id, NOW + 5000), { ...lesson, rating: 'again' });
    const card = await db.cards.get('interval:r5:up');
    expect(card).toMatchObject({ exercise: 'interval.identify', reps: 1, courseId: 'intervals' });
    expect(card?.params).toEqual({ direction: 'up' });
    expect(card?.lastReviewDay).toBe(TODAY);
  });

  it('freies Üben legt keine neuen Karten an, Wiederholungen zählen nicht', async () => {
    const id = await startSession({ type: 'practice' }, NOW);
    await recordAttempt(attempt(true, id), { ...lesson, create: false });
    expect(await db.cards.count()).toBe(0);
    await recordAttempt({ ...attempt(true, id), retry: true }, lesson);
    expect(await db.cards.count()).toBe(0);
  });

  it('pausiert Karten, vergibt Gold und zählt das Tagestraining', async () => {
    const id = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(true, id), lesson);
    await setCardPaused('interval:r5:up', true);
    expect((await db.cards.get('interval:r5:up'))?.paused).toBe(true);
    await db.unitProgress.put({
      unitId: 'intervals.a',
      courseId: 'intervals',
      passed: [],
      completedAt: NOW,
      skipped: false,
      goldAt: null,
      updatedAt: NOW,
    });
    await markGold(['intervals.a', 'intervals.fehlt'], NOW + 1);
    expect((await db.unitProgress.get('intervals.a'))?.goldAt).toBe(NOW + 1);
    await markGold(['intervals.a'], NOW + 2);
    expect((await db.unitProgress.get('intervals.a'))?.goldAt).toBe(NOW + 1);
    await recordDailyTraining(NOW);
    expect((await db.daily.get(TODAY))?.lessons).toBe(1);
  });

  it('speichert Messungen mit Verlauf', async () => {
    await addMeasurement('pitchThreshold', 12.5, { trials: 40 }, NOW);
    await addMeasurement('pitchThreshold', 9, { trials: 38 }, NOW + 1000);
    const rows = await db.measurements.where('kind').equals('pitchThreshold').sortBy('at');
    expect(rows.map((r) => r.value)).toEqual([12.5, 9]);
    expect(rows[0]?.day).toBe(TODAY);
  });

  it('Migration von Version 1: Karten entstehen aus den bisherigen Versuchen', async () => {
    db.close();
    await db.delete();
    const old = new Dexie(DB_NAME);
    old.version(1).stores({
      attempts: '++id, at, day, sessionId, exercise, item',
      sessions: '++id, startedAt, type',
      daily: 'day',
      lessonResults: '++id, at, day, courseId, unitId',
      unitProgress: 'unitId, courseId',
      mnemonics: '++id, [interval+direction]',
    });
    await old.open();
    await old.table('attempts').bulkAdd([
      { ...attempt(true, 1), day: TODAY },
      { ...attempt(false, 1, NOW + 1000), day: TODAY },
      { ...attempt(true, 1, NOW + 2000), item: 'interval:r4:up', day: TODAY },
    ]);
    old.close();

    await db.open();
    expect(db.verno).toBe(DB_VERSION);
    expect(await db.attempts.count()).toBe(3);
    const cards = await db.cards.toArray();
    expect(cards.map((c) => c.item).sort()).toEqual(['interval:r4:up', 'interval:r5:up']);
    expect(cards.every((c) => c.reps === 1)).toBe(true);
  });

  it('Migration von Version 2: Daten bleiben, Prüfungen und eigene Übungen kommen dazu', async () => {
    db.close();
    await db.delete();
    const old = new Dexie(DB_NAME);
    old.version(2).stores({
      attempts: '++id, at, day, sessionId, exercise, item',
      sessions: '++id, startedAt, type',
      daily: 'day',
      lessonResults: '++id, at, day, courseId, unitId',
      unitProgress: 'unitId, courseId',
      mnemonics: '++id, [interval+direction]',
      cards: 'item, exercise, due, introducedAt',
      measurements: '++id, kind, at',
    });
    await old.open();
    await old.table('attempts').add({ ...attempt(true, 1), day: TODAY });
    await old.table('measurements').add({ kind: 'pitchThreshold', at: NOW, day: TODAY, value: 9 });
    old.close();

    await db.open();
    expect(db.verno).toBe(DB_VERSION);
    expect(await db.attempts.count()).toBe(1);
    expect(await db.measurements.count()).toBe(1);
    expect(await db.exams.count()).toBe(0);
    expect(await db.customExercises.count()).toBe(0);
  });

  it('Migration von Version 3: Daten bleiben, das Liederbuch kommt dazu (D-139)', async () => {
    db.close();
    await db.delete();
    const old = new Dexie(DB_NAME);
    old.version(3).stores({
      attempts: '++id, at, day, sessionId, exercise, item',
      sessions: '++id, startedAt, type',
      daily: 'day',
      lessonResults: '++id, at, day, courseId, unitId',
      unitProgress: 'unitId, courseId',
      mnemonics: '++id, [interval+direction]',
      cards: 'item, exercise, due, introducedAt',
      measurements: '++id, kind, at',
      exams: '++id, at, examId',
      customExercises: '++id, updatedAt',
    });
    await old.open();
    await old.table('attempts').add({ ...attempt(true, 1), day: TODAY });
    await old.table('customExercises').add({ name: 'Alt', questions: 10, createdAt: NOW });
    old.close();

    await db.open();
    expect(db.verno).toBe(DB_VERSION);
    expect(await db.attempts.count()).toBe(1);
    expect(await db.customExercises.count()).toBe(1);
    expect(await db.songProgress.count()).toBe(0);
  });

  it('Migration von Version 4: Daten bleiben, die Aufnahmen kommen dazu (D-142)', async () => {
    db.close();
    await db.delete();
    const old = new Dexie(DB_NAME);
    old.version(4).stores({
      attempts: '++id, at, day, sessionId, exercise, item',
      sessions: '++id, startedAt, type',
      daily: 'day',
      lessonResults: '++id, at, day, courseId, unitId',
      unitProgress: 'unitId, courseId',
      mnemonics: '++id, [interval+direction]',
      cards: 'item, exercise, due, introducedAt',
      measurements: '++id, kind, at',
      exams: '++id, at, examId',
      customExercises: '++id, updatedAt',
      songProgress: 'songId, updatedAt',
    });
    await old.open();
    await old.table('songProgress').add({ songId: 'entchen', foundAt: NOW, updatedAt: NOW });
    old.close();

    await db.open();
    expect(db.verno).toBe(5);
    expect(await db.songProgress.count()).toBe(1);
    expect(await db.recordings.count()).toBe(0);
    expect(await db.recordingFiles.count()).toBe(0);
  });
});

describe('Heraushören (D-142)', () => {
  const input = { name: 'Mein Lied', type: 'audio/mpeg', size: 4, duration: 12.5 };

  it('speichert Stand und Datei getrennt, die zuletzt geöffnete zuerst', async () => {
    const first = await addRecording(input, new Blob(['abcd'], { type: 'audio/mpeg' }), NOW);
    const second = await addRecording({ ...input, name: 'Zweites' }, new Blob(['ef']), NOW + 10);
    expect((await recordingsByRecent()).map((r) => r.name)).toEqual(['Zweites', 'Mein Lied']);
    await markRecordingOpened(first, NOW + 20);
    expect((await recordingsByRecent()).map((r) => r.id)).toEqual([first, second]);

    const saved = await db.recordings.get(first);
    expect(saved).toMatchObject({
      name: 'Mein Lied',
      duration: 12.5,
      sections: [],
      position: 0,
      rate: 1,
      loop: null,
      looping: false,
      gap: 'none',
      notes: '',
    });
    expect(saved?.peaks).toBeUndefined();
    expect(await recordingFile(first)).not.toBeNull();

    await updateRecording(first, {
      position: 3.2,
      rate: 0.75,
      loop: { start: 1, end: 4 },
      looping: true,
      gap: 'echo',
      notes: 'G-Dur',
      peaks: [0, 1],
      sections: [{ id: 'a', name: 'Intro', start: 0, end: 4 }],
    });
    expect(await db.recordings.get(first)).toMatchObject({
      rate: 0.75,
      gap: 'echo',
      peaks: [0, 1],
    });

    await deleteRecording(first);
    expect(await db.recordings.get(first)).toBeUndefined();
    expect(await recordingFile(first)).toBeNull();
    expect(await db.recordings.count()).toBe(1);
  });

  it('Aufnahmen gehören nicht ins Backup und bleiben beim Ersetzen', async () => {
    await addRecording(input, new Blob(['abcd']), NOW);
    const backup = await createBackup({}, '1.0.0');
    expect(backup.schema).toBe(BACKUP_SCHEMA);
    expect(Object.keys(backup.data)).not.toContain('recordings');
    expect(Object.keys(backup.data)).not.toContain('recordingFiles');
    await restoreBackup(parseBackup(JSON.stringify(backup)));
    expect(await db.recordings.count()).toBe(1);
    expect(await db.recordingFiles.count()).toBe(1);
  });

  it('zählt nur die aktive Zeit als Übungszeit, höchstens eine Stunde', async () => {
    await recordPracticeTime('transcribe', NOW, 90_400, NOW + 600_000);
    await recordPracticeTime('transcribe', NOW, 400, NOW + 600_000);
    await recordPracticeTime('transcribe', NOW, 5 * MAX_SESSION_MS, NOW + 600_000);
    const sessions = await db.sessions.where('type').equals('transcribe').toArray();
    expect(sessions.map((s) => s.durationMs)).toEqual([90_400, MAX_SESSION_MS]);
    expect(sessions[0]).toMatchObject({ questions: 0, passed: null, endedAt: NOW + 600_000 });
    expect((await db.daily.get(TODAY))?.seconds).toBe(90 + MAX_SESSION_MS / 1000);
  });
});

describe('Runden mit Liedstellen (D-144, D-145)', () => {
  it('eine Runde zählt Zeit, Stellen und Treffer und fürs Tagesziel wie ein Lied', async () => {
    const id = await startSession({ type: 'songbook' }, NOW);
    await finishSongRound(id, { questions: 6, correct: 5 }, NOW + 150_000);
    expect(await db.sessions.get(id)).toMatchObject({
      questions: 6,
      correct: 5,
      accuracy: 5 / 6,
      passed: true,
      endedAt: NOW + 150_000,
      durationMs: 150_000,
    });
    expect(await db.daily.get(TODAY)).toMatchObject({ seconds: 150, lessons: 1, questions: 0 });
    // Schon beendet (z. B. beim Schließen): zählt nicht doppelt.
    await finishSongRound(id, { questions: 6, correct: 6 }, NOW + 200_000);
    expect(await db.daily.get(TODAY)).toMatchObject({ seconds: 150, lessons: 1 });
    expect((await db.sessions.get(id))?.correct).toBe(5);
  });

  it('nach dem Zusammenführen zählt die Runde wieder wie ein Lied', async () => {
    const id = await startSession({ type: 'songbook' }, NOW);
    await finishSongRound(id, { questions: 6, correct: 4 }, NOW + 60_000);
    const backup = await createBackup({}, '1.0.0');
    db.close();
    await db.delete();
    await db.open();
    await mergeBackup(parseBackup(JSON.stringify(backup)));
    expect(await db.daily.get(TODAY)).toMatchObject({ seconds: 60, lessons: 1 });
  });
});

describe('Liederbuch', () => {
  it('merkt sich Herausgehört, Bestwerte je Tonart und das Weitermachen', async () => {
    await saveSongResume('entchen', { key: 'C', section: 2 }, NOW);
    expect((await db.songProgress.get('entchen'))?.resume).toEqual({ key: 'C', section: 2 });
    await recordSongRun({ songId: 'entchen', mode: 'find', key: 'C', mistakes: 7 }, NOW + 1);
    await recordSongRun({ songId: 'entchen', mode: 'find', key: 'G', mistakes: 2 }, NOW + 2);
    await recordSongRun({ songId: 'entchen', mode: 'play', key: 'C', mistakes: 3 }, NOW + 3);
    await recordSongRun({ songId: 'entchen', mode: 'play', key: 'C', mistakes: 1 }, NOW + 4);
    await recordSongRun({ songId: 'entchen', mode: 'play', key: 'C', mistakes: 4 }, NOW + 5);
    expect(await db.songProgress.get('entchen')).toEqual({
      songId: 'entchen',
      foundAt: NOW + 1,
      best: { C: 1 },
      resume: null,
      // Seit dem ersten sicheren Durchgang wird aufgefrischt; am selben Tag zählt nur er (D-143).
      review: expect.objectContaining({ reps: 1, lapses: 0, lastReview: NOW + 4 }) as unknown,
      updatedAt: NOW + 5,
    });
    // Vergessen ohne Eintrag legt nichts an.
    await saveSongResume('mary', null, NOW);
    expect(await db.songProgress.get('mary')).toBeUndefined();
  });

  it('merkt sich die Begleitung getrennt von der Melodie (D-140)', async () => {
    const chords = { songId: 'mary', part: 'chords' } as const;
    await recordSongRun({ ...chords, mode: 'find', key: 'C', mistakes: 4 }, NOW);
    await recordSongRun({ ...chords, mode: 'find', key: 'G', mistakes: 0 }, NOW + 1);
    await recordSongRun({ ...chords, mode: 'play', key: 'G', mistakes: 2 }, NOW + 2);
    await recordSongRun({ ...chords, mode: 'play', key: 'G', mistakes: 1 }, NOW + 3);
    expect(await db.songProgress.get('mary')).toEqual({
      songId: 'mary',
      foundAt: null,
      best: {},
      resume: null,
      chordsFoundAt: NOW,
      chordsBest: { G: 1 },
      updatedAt: NOW + 3,
    });
    // Jeder ganze Durchgang zählt wie eine Lektion.
    expect((await db.daily.get(dayKey(new Date(NOW))))?.lessons).toBe(4);
  });

  it('merkt sich das Begleiten im Takt je Tonart (D-141)', async () => {
    const timed = { songId: 'mary', part: 'timed', mode: 'play' } as const;
    await recordSongRun({ ...timed, key: 'C', mistakes: 3 }, NOW);
    await recordSongRun({ ...timed, key: 'C', mistakes: 5 }, NOW + 1);
    await recordSongRun({ ...timed, key: 'G', mistakes: 0 }, NOW + 2);
    // Langsamer gespielt: zählt fürs Tagesziel, aber nicht als Bestwert.
    await recordSongRun({ ...timed, key: 'D', mistakes: 0, slower: true }, NOW + 3);
    expect(await db.songProgress.get('mary')).toEqual({
      songId: 'mary',
      foundAt: null,
      best: {},
      resume: null,
      chordsTimedBest: { C: 3, G: 0 },
      updatedAt: NOW + 3,
    });
    expect((await db.daily.get(dayKey(new Date(NOW))))?.lessons).toBe(4);
  });

  it('merkt sich das Singen je Art, für alle Tonarten zusammen (D-152)', async () => {
    await recordSongSing({ songId: 'mary', mode: 'echo', missed: 2 }, NOW);
    await recordSongSing({ songId: 'mary', mode: 'echo', missed: 3 }, NOW + 1);
    await recordSongSing({ songId: 'mary', mode: 'memory', missed: 1 }, NOW + 2);
    await recordSongSing({ songId: 'mary', mode: 'echo', missed: 0 }, NOW + 3);
    expect(await db.songProgress.get('mary')).toEqual({
      songId: 'mary',
      foundAt: null,
      best: {},
      resume: null,
      singBest: { echo: 0, memory: 1 },
      updatedAt: NOW + 3,
    });
    // Jedes ganz gesungene Lied zählt wie eine Lektion.
    expect((await db.daily.get(dayKey(new Date(NOW))))?.lessons).toBe(4);
    // Am Klavier bleibt alles, wie es war: Singen ist kein Auffrischen.
    await recordSongRun({ songId: 'mary', mode: 'play', key: 'C', mistakes: 0 }, NOW + 4);
    await recordSongSing({ songId: 'mary', mode: 'memory', missed: 0 }, NOW + 5);
    const record = await db.songProgress.get('mary');
    expect(record).toMatchObject({ best: { C: 0 }, singBest: { echo: 0, memory: 0 } });
    expect(record?.review?.reps).toBe(1);
  });

  it('ein Lied nur mit gesungenem Stand bleibt beim Lösen gemerkter Stellen stehen', async () => {
    await recordSongSing({ songId: 'mary', mode: 'echo', missed: 1 }, NOW);
    await noteSongLine('rhythm', { songId: 'mary', section: 2 }, false, NOW + 1);
    await noteSongLine('rhythm', { songId: 'mary', section: 2 }, true, NOW + 2);
    expect(await db.songProgress.get('mary')).toMatchObject({ singBest: { echo: 1 } });
  });

  it('plant das Auffrischen nach dem Spielen am Stück (D-143)', async () => {
    const day = 24 * 3_600_000;
    const play = { songId: 'entchen', mode: 'play' } as const;
    await recordSongRun({ ...play, key: 'C', mistakes: 0 }, NOW);
    const first = (await db.songProgress.get('entchen'))?.review;
    expect(first).toMatchObject({ reps: 1, lapses: 0, lastReview: NOW });
    const firstDue = first?.due ?? 0;
    expect(firstDue - NOW).toBeGreaterThanOrEqual(2 * day);
    expect(firstDue - NOW).toBeLessThanOrEqual(5 * day);
    // In einer neuen Tonart gewackelt: Transponieren, kein Vergessen.
    await recordSongRun({ ...play, key: 'G', mistakes: 3 }, NOW + day);
    let record = await db.songProgress.get('entchen');
    expect(record?.review).toEqual(first);
    expect(record?.best).toEqual({ C: 0, G: 3 });
    // Begleiten zählt nicht als Auffrischen der Melodie.
    await recordSongRun({ ...play, part: 'chords', key: 'C', mistakes: 0 }, NOW + 2 * day);
    expect((await db.songProgress.get('entchen'))?.review).toEqual(first);
    // Wenn es dran ist und sitzt: das nächste Mal deutlich später.
    await recordSongRun({ ...play, key: 'C', mistakes: 0 }, firstDue);
    record = await db.songProgress.get('entchen');
    expect(record?.review?.reps).toBe(2);
    expect((record?.review?.due ?? 0) - firstDue).toBeGreaterThan(firstDue - NOW);
    // Ton für Ton ist Heraushören mit Hilfen, keine Wiederholung aus dem Gedächtnis.
    const before = record?.review;
    await recordSongRun(
      { songId: 'entchen', mode: 'find', key: 'C', mistakes: 0 },
      firstDue + 9 * day,
    );
    expect((await db.songProgress.get('entchen'))?.review).toEqual(before);
  });

  it('hält den Plan alter Stände fest, bevor Begleiten ihn verschiebt (D-143)', async () => {
    const day = 24 * 3_600_000;
    const old = NOW - 20 * day;
    await db.songProgress.put({
      songId: 'mary',
      foundAt: old,
      best: { C: 0 },
      resume: null,
      updatedAt: old,
    });
    await recordSongRun(
      { songId: 'mary', part: 'chords', mode: 'find', key: 'C', mistakes: 0 },
      NOW,
    );
    let record = await db.songProgress.get('mary');
    expect(record?.updatedAt).toBe(NOW);
    expect(record?.review).toMatchObject({ reps: 1, lastReview: old });
    // Weitermachen beim Heraushören verschiebt ihn genauso wenig.
    await saveSongResume('mary', { key: 'G', section: 1 }, NOW + day);
    record = await db.songProgress.get('mary');
    expect(record?.review).toMatchObject({ reps: 1, lastReview: old });
    // Noch nicht auswendig: kein Plan.
    await saveSongResume('jakob', { key: 'C', section: 2 }, NOW);
    expect(await db.songProgress.get('jakob')).not.toHaveProperty('review');
  });

  it('führt den Fortschritt zweier Geräte zusammen', () => {
    const local = {
      songId: 'ode',
      foundAt: 500,
      best: { C: 3, G: 0 },
      resume: null,
      updatedAt: 900,
    };
    const incoming = {
      songId: 'ode',
      foundAt: 300,
      best: { C: 1, F: 2 },
      resume: { key: 'F', section: 1 },
      updatedAt: 1000,
    };
    expect(mergeSongProgress(local, incoming)).toEqual({
      songId: 'ode',
      foundAt: 300,
      best: { C: 1, G: 0, F: 2 },
      resume: { key: 'F', section: 1 },
      updatedAt: 1000,
    });
    expect(mergeSongProgress(incoming, { ...local, foundAt: null })).toMatchObject({
      foundAt: 300,
      resume: { key: 'F', section: 1 },
    });
    // Begleitung: früheres Herausgehört, je Tonart das bessere Ergebnis; ohne bleibt ohne.
    expect(
      mergeSongProgress(
        { ...local, chordsFoundAt: 700, chordsBest: { C: 2 } },
        { ...incoming, chordsBest: { C: 0, G: 3 } },
      ),
    ).toMatchObject({ chordsFoundAt: 700, chordsBest: { C: 0, G: 3 } });
    expect(
      mergeSongProgress(
        { ...local, chordsTimedBest: { C: 4, D: 1 } },
        { ...incoming, chordsTimedBest: { C: 2 } },
      ),
    ).toMatchObject({ chordsTimedBest: { C: 2, D: 1 } });
    // Singen (D-152): je Art das bessere Ergebnis; ohne bleibt ohne.
    expect(
      mergeSongProgress(
        { ...local, singBest: { echo: 2 } },
        { ...incoming, singBest: { echo: 3, memory: 1 } },
      ),
    ).toMatchObject({ singBest: { echo: 2, memory: 1 } });
    // Auffrischen (D-143): der zuletzt wiederholte Stand gilt, ein fehlender bleibt fehlend.
    const memory = (lastReview: number, reps: number) => ({
      due: lastReview + 5,
      stability: 3,
      difficulty: 5,
      scheduledDays: 3,
      reps,
      lapses: 0,
      state: 'review' as const,
      lastReview,
      lastReviewDay: '2026-12-14',
    });
    expect(
      mergeSongProgress(
        { ...local, review: memory(800, 2) },
        { ...incoming, review: memory(600, 4) },
      ).review,
    ).toEqual(memory(800, 2));
    expect(mergeSongProgress(local, { ...incoming, review: memory(600, 4) }).review).toEqual(
      memory(600, 4),
    );
    expect(mergeSongProgress(local, incoming)).not.toHaveProperty('review');
    expect(mergeSongProgress(local, incoming)).not.toHaveProperty('chordsTimedBest');
    expect(mergeSongProgress(local, incoming)).not.toHaveProperty('chordsBest');
    expect(mergeSongProgress(local, incoming)).not.toHaveProperty('chordsFoundAt');
    expect(mergeSongProgress(local, incoming)).not.toHaveProperty('singBest');
  });

  it('prüft Liederbuch-Zeilen im Backup', () => {
    // Auffrischen (D-143): ein vollständiger Stand bleibt, ein kaputter fällt weg.
    const REVIEW = {
      due: NOW + 3,
      stability: 3.17,
      difficulty: 5.3,
      scheduledDays: 3,
      reps: 1,
      lapses: 0,
      state: 'review',
      lastReview: NOW,
      lastReviewDay: TODAY,
    };
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 4,
        data: {
          songProgress: [
            {
              songId: 'ode',
              foundAt: 'gestern',
              best: { C: 2, G: -1, F: 'viel', D: 1.5 },
              resume: { key: 'C', section: -2 },
              updatedAt: NOW,
            },
            { songId: 'mary', best: 'kaputt', updatedAt: NOW },
            { songId: 7, best: {}, updatedAt: NOW },
            {
              songId: 'jingle',
              foundAt: null,
              best: {},
              resume: null,
              chordsFoundAt: 5,
              chordsBest: { C: 0, G: -3 },
              chordsTimedBest: { C: 2, G: 0.5 },
              review: REVIEW,
              singBest: { echo: 1, memory: -1, laut: 0 },
              updatedAt: NOW,
            },
            {
              songId: 'auld',
              foundAt: null,
              best: {},
              resume: null,
              chordsFoundAt: 'neulich',
              chordsBest: 'alles',
              chordsTimedBest: [3],
              review: { ...REVIEW, state: 'vergessen' },
              singBest: 'oft',
              updatedAt: NOW,
            },
          ],
        },
      }),
    );
    expect(parsed.data.songProgress).toEqual([
      { songId: 'ode', foundAt: null, best: { C: 2 }, resume: null, updatedAt: NOW },
      {
        songId: 'jingle',
        foundAt: null,
        best: {},
        resume: null,
        chordsFoundAt: 5,
        chordsBest: { C: 0 },
        chordsTimedBest: { C: 2 },
        review: REVIEW,
        singBest: { echo: 1 },
        updatedAt: NOW,
      },
      { songId: 'auld', foundAt: null, best: {}, resume: null, updatedAt: NOW },
    ]);
    expect(parsed.dropped).toBe(2);
  });
});

describe('Daneben kommt wieder (D-148)', () => {
  it('merkt sich die Tonart, in der die Stelle danebenlag', async () => {
    await noteSongLine('tonic', { songId: 'mary', section: 1, key: 'G' }, false, NOW);
    expect((await db.songProgress.get('mary'))?.misses).toEqual([
      { tool: 'tonic', section: 1, key: 'G', at: NOW },
    ]);
    // Wieder daneben, jetzt in D: Es zählt die letzte Tonart.
    await noteSongLine('tonic', { songId: 'mary', section: 1, key: 'D' }, false, NOW + 1);
    expect((await db.songProgress.get('mary'))?.misses).toEqual([
      { tool: 'tonic', section: 1, key: 'D', at: NOW + 1 },
    ]);
    // Richtig in einer anderen Tonart: In jeder Tonart ist es dieselbe Stelle.
    await noteSongLine('tonic', { songId: 'mary', section: 1, key: 'F' }, true, NOW + 2);
    expect(await db.songProgress.get('mary')).toBeUndefined();
  });

  it('merkt eine Stelle, die danebenlag, und löst sie, sobald sie sitzt', async () => {
    await noteSongLine('rhythm', { songId: 'mary', section: 2 }, false, NOW);
    // Ein Lied ohne Fortschritt bekommt einen leeren Eintrag, der nicht als geübt gilt.
    expect(await db.songProgress.get('mary')).toEqual({
      songId: 'mary',
      foundAt: null,
      best: {},
      resume: null,
      updatedAt: 0,
      misses: [{ tool: 'rhythm', section: 2, at: NOW }],
    });
    // Noch einmal daneben: dieselbe Stelle, neuer Zeitpunkt. Andere Werkzeuge und Töne zählen extra.
    await noteSongLine('rhythm', { songId: 'mary', section: 2 }, false, NOW + 5);
    await noteSongLine('tonic', { songId: 'mary', section: 2 }, false, NOW + 6);
    await noteSongLine('degrees', { songId: 'mary', section: 2, note: 4 }, false, NOW + 7);
    await noteSongLine('degrees', { songId: 'mary', section: 2, note: 6 }, false, NOW + 8);
    expect((await db.songProgress.get('mary'))?.misses).toEqual([
      { tool: 'rhythm', section: 2, at: NOW + 5 },
      { tool: 'tonic', section: 2, at: NOW + 6 },
      { tool: 'degrees', section: 2, note: 4, at: NOW + 7 },
      { tool: 'degrees', section: 2, note: 6, at: NOW + 8 },
    ]);
    // Richtig löst nur genau diese Stelle; eine richtige Stelle ohne Eintrag schreibt nichts.
    await noteSongLine('degrees', { songId: 'mary', section: 2, note: 4 }, true, NOW + 9);
    await noteSongLine('rhythm', { songId: 'jakob', section: 0 }, true, NOW + 9);
    expect(await db.songProgress.get('jakob')).toBeUndefined();
    expect((await db.songProgress.get('mary'))?.misses).toEqual([
      { tool: 'rhythm', section: 2, at: NOW + 5 },
      { tool: 'tonic', section: 2, at: NOW + 6 },
      { tool: 'degrees', section: 2, note: 6, at: NOW + 8 },
    ]);
    for (const [tool, note] of [
      ['rhythm', undefined],
      ['tonic', undefined],
      ['degrees', 6],
    ] as const) {
      await noteSongLine(tool, { songId: 'mary', section: 2, note }, true, NOW + 10);
    }
    // Nichts kommt mehr wieder: Der leere Eintrag verschwindet.
    expect(await db.songProgress.get('mary')).toBeUndefined();
  });

  it('lässt den Fortschritt im Liederbuch und das Auffrischen unberührt', async () => {
    await saveSongResume('jakob', { key: 'G', section: 1 }, NOW);
    await noteSongLine('wrongNote', { songId: 'jakob', section: 1 }, false, NOW + 50);
    expect(await db.songProgress.get('jakob')).toEqual({
      songId: 'jakob',
      foundAt: null,
      best: {},
      resume: { key: 'G', section: 1 },
      updatedAt: NOW,
      misses: [{ tool: 'wrongNote', section: 1, at: NOW + 50 }],
    });
    // Der Liederbuch-Trainer behält die gemerkten Stellen.
    await recordSongRun({ songId: 'jakob', mode: 'find', key: 'G', mistakes: 0 }, NOW + 60);
    expect(await db.songProgress.get('jakob')).toMatchObject({
      foundAt: NOW + 60,
      updatedAt: NOW + 60,
      misses: [{ tool: 'wrongNote', section: 1, at: NOW + 50 }],
    });
    // Ist sie gelöst, bleibt der Fortschritt stehen.
    await noteSongLine('wrongNote', { songId: 'jakob', section: 1 }, true, NOW + 70);
    expect(await db.songProgress.get('jakob')).toEqual({
      songId: 'jakob',
      foundAt: NOW + 60,
      best: {},
      resume: null,
      updatedAt: NOW + 60,
    });
    // Ein alter Stand ohne Auffrisch-Plan (vor D-143) rechnet mit `updatedAt`: Er bleibt gleich.
    await db.songProgress.put({
      songId: 'ode',
      foundAt: NOW - 9,
      best: { C: 0 },
      resume: null,
      updatedAt: NOW - 5,
    });
    await noteSongLine('tonic', { songId: 'ode', section: 0 }, false, NOW);
    expect(await db.songProgress.get('ode')).toMatchObject({ updatedAt: NOW - 5 });
    expect(await db.songProgress.get('ode')).not.toHaveProperty('review');
  });

  it('merkt sich je Werkzeug höchstens zwölf Stellen, die jüngsten', async () => {
    const songs = ['entchen', 'haenschen', 'jakob', 'morgen', 'mary', 'london', 'macdonald'];
    for (let i = 0; i < 14; i++) {
      await noteSongLine('rhythm', { songId: songs[i % 7] ?? 'mary', section: i }, false, NOW + i);
    }
    await noteSongLine('tonic', { songId: 'entchen', section: 0 }, false, NOW - 100);
    const all = (await db.songProgress.toArray()).flatMap((r) => r.misses ?? []);
    const rhythm = all.filter((m) => m.tool === 'rhythm').map((m) => m.section);
    expect(rhythm.sort((a, b) => a - b)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    // Die anderen Werkzeuge zählen für sich, auch mit einem älteren Eintrag.
    expect(all.filter((m) => m.tool === 'tonic')).toEqual([
      { tool: 'tonic', section: 0, at: NOW - 100 },
    ]);
  });

  it('führt die gemerkten Stellen zweier Geräte zusammen', () => {
    const base = { foundAt: null, best: {}, resume: null };
    const merged = mergeSongProgress(
      {
        songId: 'mary',
        ...base,
        updatedAt: 0,
        misses: [
          { tool: 'rhythm', section: 1, at: 10 },
          { tool: 'degrees', section: 0, note: 3, at: 50 },
        ],
      },
      {
        songId: 'mary',
        ...base,
        updatedAt: 0,
        misses: [
          { tool: 'rhythm', section: 1, at: 30 },
          { tool: 'degrees', section: 0, note: 5, at: 20 },
        ],
      },
    );
    expect(merged.misses).toEqual([
      { tool: 'rhythm', section: 1, at: 30 },
      { tool: 'degrees', section: 0, note: 3, at: 50 },
      { tool: 'degrees', section: 0, note: 5, at: 20 },
    ]);
    expect(merged.updatedAt).toBe(0);
    expect(
      mergeSongProgress(
        { songId: 'mary', ...base, updatedAt: 4 },
        { songId: 'mary', ...base, updatedAt: 3 },
      ),
    ).not.toHaveProperty('misses');
  });

  it('prüft gemerkte Stellen im Backup', () => {
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 4,
        data: {
          songProgress: [
            {
              songId: 'mary',
              foundAt: null,
              best: {},
              resume: null,
              updatedAt: 0,
              misses: [
                { tool: 'rhythm', section: 1, at: 10, extra: 'weg' },
                { tool: 'rhythm', section: 1, at: 40 },
                { tool: 'degrees', section: 0, note: 3, at: 50 },
                { tool: 'klavier', section: 0, at: 5 },
                { tool: 'tonic', section: -1, at: 5 },
                { tool: 'tonic', section: 1.5, at: 5 },
                { tool: 'tonic', section: 1, at: 'gestern' },
                { tool: 'degrees', section: 0, note: -2, at: 5 },
                'kaputt',
                null,
              ],
            },
            { songId: 'ode', foundAt: null, best: {}, resume: null, updatedAt: 3, misses: 'alle' },
          ],
        },
      }),
    );
    expect(parsed.data.songProgress).toEqual([
      {
        songId: 'mary',
        foundAt: null,
        best: {},
        resume: null,
        updatedAt: 0,
        misses: [
          { tool: 'rhythm', section: 1, at: 40 },
          { tool: 'degrees', section: 0, note: 3, at: 50 },
        ],
      },
      { songId: 'ode', foundAt: null, best: {}, resume: null, updatedAt: 3 },
    ]);
    expect(parsed.dropped).toBe(0);
  });
});

describe('Backup', () => {
  it('exportiert und stellt alle Daten wieder her', async () => {
    const id = await startSession({ type: 'lesson' }, NOW);
    await recordAttempt(attempt(true, id));
    await addMnemonic({ interval: 'g6', direction: 'up', title: 'Eigenes', note: '' }, NOW);
    const backup = await createBackup({ theme: 'light' }, '1.2.3');
    expect(backup).toMatchObject({
      format: BACKUP_FORMAT,
      version: 1,
      schema: BACKUP_SCHEMA,
      app: '1.2.3',
    });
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

  it('behält Versuche mit unpassenden Angaben zur Sicherheit, ohne diese Angaben (D-137)', () => {
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 3,
        data: {
          attempts: [
            {
              ...attempt(true, 1),
              day: TODAY,
              changes: 2,
              certainty: 'unsure',
              wavered: [{ expected: 'interval:r5:up', given: 'interval:r4:up' }],
            },
            { ...attempt(true, 1), day: TODAY, changes: -1, certainty: 'egal', wavered: 5 },
            { ...attempt(true, 1), day: TODAY, wavered: [{ expected: 1 }] },
          ],
        },
      }),
    );
    expect(parsed.dropped).toBe(0);
    expect(parsed.data.attempts[0]).toMatchObject({
      changes: 2,
      certainty: 'unsure',
      wavered: [{ expected: 'interval:r5:up', given: 'interval:r4:up' }],
    });
    for (const row of parsed.data.attempts.slice(1)) {
      expect(row).not.toHaveProperty('changes');
      expect(row).not.toHaveProperty('certainty');
      expect(row).not.toHaveProperty('wavered');
      expect(row).toHaveProperty('helps');
    }
  });

  it('baut Karten aus Backups von Phase 3 nach', () => {
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 1,
        data: { attempts: [{ ...attempt(true, 1), day: TODAY }] },
      }),
    );
    expect(parsed.data.cards).toHaveLength(1);
    expect(parsed.data.cards[0]).toMatchObject({ item: 'interval:r5:up', reps: 1 });
  });

  it('zählt verworfene Zeilen und verlangt die Hilfen eines Versuchs', () => {
    const noHelps: Partial<ReturnType<typeof attempt>> = attempt(true, 1);
    delete noHelps.helps;
    const parsed = parseBackup(
      JSON.stringify({
        format: BACKUP_FORMAT,
        version: 1,
        schema: 3,
        data: {
          attempts: [
            { ...attempt(true, 1), day: TODAY },
            { ...noHelps, day: TODAY },
          ],
        },
      }),
    );
    expect(parsed.data.attempts).toHaveLength(1);
    expect(parsed.dropped).toBe(1);
  });

  it('führt ein Backup von einem anderen Gerät zusammen, ohne etwas doppelt zu zählen', async () => {
    const progress = (passed: string[], completedAt: number | null, skipped = false) => ({
      unitId: 'intervals.r8-r5-up',
      courseId: 'intervals',
      passed,
      completedAt,
      skipped,
      goldAt: null,
      updatedAt: NOW,
    });
    const lesson = (at: number, sessionId: number, lessonId: string) => ({
      at,
      sessionId,
      courseId: 'intervals',
      unitId: 'intervals.r8-r5-up',
      lessonId,
      title: `Lektion ${lessonId}`,
      accuracy: 1,
      score: 1,
      medianRtMs: 1000,
      passed: true,
    });

    // Gerät A (z. B. iPhone): eine Lektion mit zwei Versuchen, Meilenstein bestanden.
    const a = await startSession({ type: 'lesson', courseId: 'intervals' }, NOW);
    await recordAttempt(attempt(true, a, NOW + 1000), {
      rating: 'good',
      create: true,
      courseId: 'intervals',
      params: null,
    });
    await recordAttempt(attempt(false, a, NOW + 2000));
    await finishSession(a, { questions: 2, correct: 1, accuracy: 0.5, passed: true }, NOW + 60_000);
    await recordLessonResult(lesson(NOW + 60_000, a, 'meilenstein'), [
      progress(['1', 'meilenstein'], NOW + 60_000),
    ]);
    await addMeasurement('pitchThreshold', 25, {}, NOW);
    const fromA = parseBackup(JSON.stringify(await createBackup({ theme: 'light' }, 'A')));

    // Gerät B (z. B. Mac): eigene Sitzung am selben Tag, Lektion 2 bestanden.
    db.close();
    await db.delete();
    await db.open();
    await startSession({ type: 'practice' }, NOW - 50_000);
    const b = await startSession({ type: 'lesson', courseId: 'intervals' }, NOW - 40_000);
    await recordAttempt(attempt(true, b, NOW - 30_000));
    await finishSession(b, { questions: 1, correct: 1, accuracy: 1, passed: true }, NOW - 20_000);
    await recordLessonResult(lesson(NOW - 20_000, b, '2'), [progress(['2'], null)]);
    const before = await db.daily.get(TODAY);
    expect(before).toMatchObject({ questions: 1, lessons: 1 });

    const report = await mergeBackup(fromA);
    expect(report.added).toMatchObject({
      sessions: 1,
      attempts: 2,
      lessonResults: 1,
      measurements: 1,
      cards: 1,
      mnemonics: 0,
    });
    expect(report.updated.unitProgress).toBe(1);
    expect(report.updated.daily).toBe(1);

    // Versuche zeigen auf die neue Nummer der übernommenen Sitzung.
    const imported = await db.sessions.where('startedAt').equals(NOW).first();
    const ids = new Set((await db.attempts.toArray()).map((x) => x.sessionId));
    expect(imported?.id).toBeDefined();
    expect(ids).toEqual(new Set([b, imported?.id]));
    expect(imported?.id).not.toBe(a);

    // Tag: eigene Werte plus die neuen Einträge von Gerät A.
    expect(await db.daily.get(TODAY)).toMatchObject({
      questions: 3,
      correct: 2,
      lessons: 2,
      seconds: (before?.seconds ?? 0) + 60,
    });
    expect(await db.unitProgress.get('intervals.r8-r5-up')).toMatchObject({
      passed: ['2', '1', 'meilenstein'],
      completedAt: NOW + 60_000,
      skipped: false,
    });

    // Ein zweites Mal einlesen ändert nichts.
    const again = await mergeBackup(fromA);
    expect(Object.values(again.added).every((n) => n === 0)).toBe(true);
    expect(Object.values(again.updated).every((n) => n === 0)).toBe(true);
    expect((await db.daily.get(TODAY))?.questions).toBe(3);
  });

  it('nimmt beim Zusammenführen den zuletzt wiederholten Kartenstand', () => {
    const card = {
      item: 'interval:r5:up',
      exercise: 'interval.identify',
      courseId: 'intervals',
      params: null,
      introducedAt: NOW,
      due: NOW,
      stability: 1,
      difficulty: 5,
      scheduledDays: 1,
      reps: 1,
      lapses: 0,
      state: 'review' as const,
      lastReview: NOW,
      lastReviewDay: TODAY,
      paused: false,
    };
    const newer = { ...card, introducedAt: NOW + 5, lastReview: NOW + 10, reps: 2 };
    expect(pickCard(card, newer)).toMatchObject({ reps: 2, introducedAt: NOW });
    expect(pickCard(newer, card)).toMatchObject({ reps: 2, introducedAt: NOW });
    const skipped = {
      unitId: 'x.y',
      courseId: 'x',
      passed: [],
      completedAt: NOW,
      skipped: true,
      goldAt: null,
      updatedAt: NOW,
    };
    expect(
      mergeProgress(skipped, { ...skipped, skipped: false, completedAt: NOW + 1 }),
    ).toMatchObject({ completedAt: NOW, skipped: false });
    expect(mergeProgress(skipped, { ...skipped, completedAt: null, skipped: false })).toMatchObject(
      {
        skipped: true,
      },
    );
  });

  it('benennt Dateien nach dem Datum', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('ohrwerk-backup-2026-01-05.json');
  });
});
