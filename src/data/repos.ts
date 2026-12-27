import { dayKey } from '@/learning/streak';
import type { UnitProgressData } from '@/learning/courses/types';
import { newCard, reviewCard, type SrsRating } from '@/learning/srs/srs';
import { reviewSongRun, songReviewOf } from '@/exercises/by-ear/song-review';
import { CLEAN_MAX, type SongSingMode } from '@/exercises/by-ear/song-progress';
import {
  MISS_MAX,
  sameLine,
  type SongLine,
  type SongMiss,
  type SongTool,
} from '@/exercises/by-ear/song-misses';
import type { ParamValue } from '@/exercises/types';
import {
  db,
  seedMnemonics,
  type AttemptRecord,
  type CardRecord,
  type CustomExerciseRecord,
  type MeasurementKind,
  type MeasurementRecord,
  type DailyRecord,
  type ExamRecord,
  type LessonResultRecord,
  type MnemonicRecord,
  type SessionRecord,
  type SessionType,
  type SongProgressRecord,
} from './db';

/** Längste Sitzungsdauer, die als Übungszeit zählt (vergessene offene Tabs). */
export const MAX_SESSION_MS = 60 * 60 * 1000;

function emptyDay(day: string): DailyRecord {
  return { day, seconds: 0, questions: 0, correct: 0, lessons: 0 };
}

async function bumpDaily(day: string, change: Partial<Omit<DailyRecord, 'day'>>): Promise<void> {
  const current = (await db.daily.get(day)) ?? emptyDay(day);
  await db.daily.put({
    day,
    seconds: current.seconds + (change.seconds ?? 0),
    questions: current.questions + (change.questions ?? 0),
    correct: current.correct + (change.correct ?? 0),
    lessons: current.lessons + (change.lessons ?? 0),
  });
}

export interface SessionMeta {
  type: SessionType;
  courseId?: string | null;
  unitId?: string | null;
  lessonId?: string | null;
}

export async function startSession(meta: SessionMeta, now = Date.now()): Promise<number> {
  const id = await db.sessions.add({
    type: meta.type,
    courseId: meta.courseId ?? null,
    unitId: meta.unitId ?? null,
    lessonId: meta.lessonId ?? null,
    startedAt: now,
    endedAt: null,
    durationMs: 0,
    questions: 0,
    correct: 0,
    accuracy: null,
    passed: null,
  });
  if (id === undefined) throw new Error('Sitzung konnte nicht gespeichert werden');
  return id;
}

export type AttemptInput = Omit<AttemptRecord, 'id' | 'day'>;

/** Wie ein Versuch die Lernkarte verändert. */
export interface CardUpdate {
  rating: SrsRating;
  /** Karte anlegen, falls es sie noch nicht gibt (in Lektionen und Springen-Tests). */
  create: boolean;
  courseId: string | null;
  params: Readonly<Record<string, ParamValue>> | null;
}

/**
 * Speichert einen Versuch, zählt ihn in die Tagesstatistik und aktualisiert die Lernkarte
 * (nur die erste Abfrage pro Tag zählt, D-010).
 */
export async function recordAttempt(input: AttemptInput, card?: CardUpdate): Promise<void> {
  const day = dayKey(new Date(input.at));
  await db.transaction('rw', db.attempts, db.daily, db.cards, async () => {
    await db.attempts.add({ ...input, day });
    await bumpDaily(day, { questions: 1, correct: input.correct ? 1 : 0 });
    if (!card || input.retry) return;
    const existing = await db.cards.get(input.item);
    if (!existing && !card.create) return;
    const base =
      existing ??
      newCard(
        {
          item: input.item,
          exercise: input.exercise,
          courseId: card.courseId,
          params: card.params,
        },
        input.at,
      );
    // Eine kaputte Karte darf den Versuch und die Tageszahlen nicht mitreißen.
    let reviewed: CardRecord;
    try {
      reviewed = reviewCard(base, card.rating, input.at, day);
    } catch (error) {
      console.error('Lernkarte konnte nicht aktualisiert werden', input.item, error);
      return;
    }
    await db.cards.put(
      card.create && card.params ? { ...reviewed, params: card.params } : reviewed,
    );
  });
}

/** Karte pausieren (kommt nicht mehr ins Tagestraining) oder wieder aufnehmen. */
export async function setCardPaused(item: string, paused: boolean): Promise<void> {
  await db.cards.update(item, { paused });
}

/** Markiert Einheiten als Gold. */
export async function markGold(unitIds: readonly string[], at = Date.now()): Promise<void> {
  if (unitIds.length === 0) return;
  await db.transaction('rw', db.unitProgress, async () => {
    for (const unitId of unitIds) {
      const row = await db.unitProgress.get(unitId);
      if (row?.goldAt === null) await db.unitProgress.put({ ...row, goldAt: at, updatedAt: at });
    }
  });
}

/** Zählt ein beendetes Tagestraining wie eine Lektion (Streak und Tagesziel). */
export async function recordDailyTraining(at = Date.now()): Promise<void> {
  await db.transaction('rw', db.daily, async () => {
    await bumpDaily(dayKey(new Date(at)), { lessons: 1 });
  });
}

// ── Messungen ────────────────────────────────────────────────────────────────

export async function addMeasurement(
  kind: MeasurementKind,
  value: number,
  details: Record<string, unknown>,
  at = Date.now(),
): Promise<number> {
  const record: MeasurementRecord = { kind, at, day: dayKey(new Date(at)), value, details };
  const id = await db.measurements.add(record);
  if (id === undefined) throw new Error('Messung konnte nicht gespeichert werden');
  return id;
}

export interface SessionOutcome {
  questions: number;
  correct: number;
  accuracy: number | null;
  passed: boolean | null;
}

/** Schließt eine Sitzung ab (auch abgebrochene) und schreibt die Übungszeit gut. */
export async function finishSession(
  id: number,
  outcome: SessionOutcome,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.sessions, db.daily, async () => {
    const session = await db.sessions.get(id);
    if (session?.endedAt !== null) return;
    const durationMs = Math.min(MAX_SESSION_MS, Math.max(0, now - session.startedAt));
    await db.sessions.update(id, { ...outcome, endedAt: now, durationMs });
    await bumpDaily(dayKey(new Date(now)), { seconds: Math.round(durationMs / 1000) });
  });
}

/** So lange ohne Antwort gilt eine offene Sitzung beim Start der App als verwaist (D-163). */
export const STALE_SESSION_IDLE_MS = 30 * 60 * 1000;

/** Letzte Antwort einer Sitzung, sonst ihr Beginn. */
async function lastActivity(session: SessionRecord & { id: number }): Promise<number> {
  const attempts = await db.attempts.where('sessionId').equals(session.id).toArray();
  return attempts.reduce((last, attempt) => Math.max(last, attempt.at), session.startedAt);
}

/**
 * Schließt eine Sitzung, die nie ordentlich beendet wurde, etwa weil iOS die App im Hintergrund
 * geschlossen hat (D-163). Fragen und Treffer kommen aus den gespeicherten Antworten (erste
 * Versuche, wie bei `finishSession`), die Übungszeit reicht bis zur letzten Antwort. Gibt zurück,
 * ob die Sitzung noch offen war.
 */
export async function closeStaleSession(id: number): Promise<boolean> {
  return db.transaction('rw', db.sessions, db.attempts, db.daily, async () => {
    const session = await db.sessions.get(id);
    if (session?.endedAt !== null) return false;
    const attempts = await db.attempts.where('sessionId').equals(id).toArray();
    const first = attempts.filter((attempt) => !attempt.retry);
    const correct = first.filter((attempt) => attempt.correct).length;
    const endedAt = attempts.reduce(
      (last, attempt) => Math.max(last, attempt.at),
      session.startedAt,
    );
    const durationMs = Math.min(MAX_SESSION_MS, endedAt - session.startedAt);
    await db.sessions.update(id, {
      questions: first.length,
      correct,
      accuracy: first.length > 0 ? correct / first.length : null,
      passed: null,
      endedAt,
      durationMs,
    });
    // Ohne Dauer nichts gutschreiben: Ein leerer Tageseintrag soll keinen Tag anlegen.
    if (durationMs >= 1000) {
      await bumpDaily(dayKey(new Date(endedAt)), { seconds: Math.round(durationMs / 1000) });
    }
    return true;
  });
}

/**
 * Beim Start der App: offene Sitzungen schließen, in denen seit einer halben Stunde nichts mehr
 * beantwortet wurde. So zählt auch die Übungszeit von Lektionen, die nie zu Ende kamen; eine
 * gerade laufende Sitzung (etwa in einem zweiten Tab) bleibt unberührt. Gibt die Zahl zurück.
 */
export async function closeStaleSessions(now = Date.now()): Promise<number> {
  const open = await db.sessions.filter((session) => session.endedAt === null).toArray();
  let closed = 0;
  for (const session of open) {
    if (session.id === undefined) continue;
    const last = await lastActivity({ ...session, id: session.id });
    if (now - last < STALE_SESSION_IDLE_MS) continue;
    if (await closeStaleSession(session.id)) closed += 1;
  }
  return closed;
}

/**
 * Ende einer Runde mit Liedstellen („Falscher Ton im Lied“, D-144; „Stufen im Lied“, D-145). Die
 * Sitzung bekommt Stellen und Treffer, und die Runde zählt fürs Tagesziel wie ein ganzes Lied im
 * Liederbuch (eine Lektion).
 */
export async function finishSongRound(
  id: number,
  result: { questions: number; correct: number },
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.sessions, db.daily, async () => {
    const session = await db.sessions.get(id);
    if (session?.endedAt !== null) return;
    const durationMs = Math.min(MAX_SESSION_MS, Math.max(0, now - session.startedAt));
    await db.sessions.update(id, {
      questions: result.questions,
      correct: result.correct,
      accuracy: result.questions > 0 ? result.correct / result.questions : null,
      passed: true,
      endedAt: now,
      durationMs,
    });
    await bumpDaily(dayKey(new Date(now)), {
      seconds: Math.round(durationMs / 1000),
      lessons: 1,
    });
  });
}

/**
 * Übungszeit ohne Fragen (Heraushören, D-142): eine abgeschlossene Sitzung mit der aktiven Zeit.
 * Die Seite misst selbst, wann wirklich geübt wurde (Musik lief oder auf der Klaviatur gespielt).
 */
export async function recordPracticeTime(
  type: SessionType,
  startedAt: number,
  activeMs: number,
  now = Date.now(),
): Promise<void> {
  const durationMs = Math.round(Math.min(MAX_SESSION_MS, Math.max(0, activeMs)));
  if (durationMs < 1000) return;
  await db.transaction('rw', db.sessions, db.daily, async () => {
    await db.sessions.add({
      type,
      courseId: null,
      unitId: null,
      lessonId: null,
      startedAt,
      endedAt: now,
      durationMs,
      questions: 0,
      correct: 0,
      accuracy: null,
      passed: null,
    });
    await bumpDaily(dayKey(new Date(now)), { seconds: Math.round(durationMs / 1000) });
  });
}

export type LessonResultInput = Omit<LessonResultRecord, 'id' | 'day'>;

/**
 * Speichert ein Lektionsergebnis samt Fortschritt der Einheit(en) in einem Schritt.
 * Jede beendete Lektion zählt fürs Tagesziel, bestanden oder nicht.
 */
export async function recordLessonResult(
  result: LessonResultInput,
  progress: readonly UnitProgressData[],
): Promise<void> {
  const day = dayKey(new Date(result.at));
  await db.transaction('rw', db.lessonResults, db.unitProgress, db.daily, async () => {
    await db.lessonResults.add({ ...result, day });
    if (progress.length > 0) await db.unitProgress.bulkPut([...progress]);
    await bumpDaily(day, { lessons: 1 });
  });
}

export type ExamInput = Omit<ExamRecord, 'id' | 'day'>;

/** Speichert ein Prüfungsergebnis und trägt „bestanden“ in die Sitzung ein. */
export async function recordExam(input: ExamInput): Promise<number> {
  const day = dayKey(new Date(input.at));
  return db.transaction('rw', db.exams, db.sessions, async () => {
    const id = await db.exams.add({ ...input, day });
    if (input.sessionId > 0) await db.sessions.update(input.sessionId, { passed: input.passed });
    if (id === undefined) throw new Error('Prüfung konnte nicht gespeichert werden');
    return id;
  });
}

// ── Eigene Übungen ───────────────────────────────────────────────────────────

export type CustomExerciseInput = Omit<
  CustomExerciseRecord,
  'id' | 'createdAt' | 'updatedAt' | 'lastUsedAt'
>;

/** Legt eine eigene Übung an (ohne `id`) oder ändert eine vorhandene. */
export async function saveCustomExercise(
  input: CustomExerciseInput,
  id: number | null,
  now = Date.now(),
): Promise<number> {
  const record = { ...input, name: input.name.trim() };
  if (id !== null) {
    const changed = await db.customExercises.update(id, { ...record, updatedAt: now });
    if (changed === 0) throw new Error('Eigene Übung gibt es nicht mehr');
    return id;
  }
  const created = await db.customExercises.add({
    ...record,
    createdAt: now,
    updatedAt: now,
    lastUsedAt: null,
  });
  if (created === undefined) throw new Error('Eigene Übung konnte nicht gespeichert werden');
  return created;
}

export async function markCustomExerciseUsed(id: number, now = Date.now()): Promise<void> {
  await db.customExercises.update(id, { lastUsedAt: now });
}

export async function deleteCustomExercise(id: number): Promise<void> {
  await db.customExercises.delete(id);
}

// ── Eselsbrücken ─────────────────────────────────────────────────────────────

export type MnemonicInput = Pick<MnemonicRecord, 'interval' | 'direction' | 'title' | 'note'>;

export async function addMnemonic(input: MnemonicInput, now = Date.now()): Promise<number> {
  const id = await db.mnemonics.add({
    ...input,
    title: input.title.trim(),
    note: input.note.trim(),
    song: null,
    preinstalled: false,
    createdAt: now,
  });
  if (id === undefined) throw new Error('Eselsbrücke konnte nicht gespeichert werden');
  return id;
}

export async function updateMnemonic(
  id: number,
  change: Pick<MnemonicRecord, 'title' | 'note'>,
): Promise<void> {
  await db.mnemonics.update(id, { title: change.title.trim(), note: change.note.trim() });
}

export async function deleteMnemonic(id: number): Promise<void> {
  await db.mnemonics.delete(id);
}

/** Stellt gelöschte vorinstallierte Eselsbrücken wieder her (eigene bleiben unberührt). */
export async function restoreMnemonicSeeds(now = Date.now()): Promise<number> {
  return db.transaction('rw', db.mnemonics, async () => {
    const existing = await db.mnemonics.toArray();
    const has = new Set(existing.map((m) => `${m.interval}:${m.direction}:${m.title}`));
    const missing = seedMnemonics(now).filter(
      (m) => !has.has(`${m.interval}:${m.direction}:${m.title}`),
    );
    if (missing.length > 0) await db.mnemonics.bulkAdd(missing);
    return missing.length;
  });
}

// ── Liederbuch ───────────────────────────────────────────────────────────────

function emptySong(songId: string, now: number): SongProgressRecord {
  return { songId, foundAt: null, best: {}, resume: null, updatedAt: now };
}

/** Bestwert je Tonart: das bessere (kleinere) Ergebnis bleibt. */
function withBest(
  best: Readonly<Record<string, number>>,
  key: string,
  mistakes: number,
): Record<string, number> {
  const previous = best[key];
  return { ...best, [key]: previous === undefined ? mistakes : Math.min(previous, mistakes) };
}

/**
 * Liederbuch (D-139): ein Durchgang ist fertig. Heraushören merkt sich, wann das Lied zum ersten
 * Mal ganz gefunden wurde; am Stück zählt je Tonart das beste Ergebnis. Dasselbe gilt für die
 * Begleitung (`part: 'chords'`, D-140) und fürs Begleiten im Takt (`part: 'timed'`, D-141; dort
 * zählen die Wackler, langsamer gespielt nur fürs Tagesziel). Ein ganzes Lied zählt fürs
 * Tagesziel und die Serie wie eine Lektion.
 */
/**
 * Alte Stände ohne Auffrisch-Plan (vor D-143): Der Plan leitet sich aus `updatedAt` ab. Er wird
 * festgehalten, bevor ein anderer Eintrag `updatedAt` verschiebt; sonst rückte das Auffrischen mit.
 */
function keepReview(known: SongProgressRecord): SongProgressRecord {
  if (known.review) return known;
  const derived = songReviewOf(known);
  return derived ? { ...known, review: derived } : known;
}

export async function recordSongRun(
  run: {
    songId: string;
    mode: 'find' | 'play';
    key: string;
    mistakes: number;
    part?: 'melody' | 'chords' | 'timed';
    /** Im Takt, aber langsamer als das Lied: kein Bestwert. */
    slower?: boolean;
  },
  now = Date.now(),
): Promise<SongProgressRecord> {
  return db.transaction('rw', db.songProgress, db.daily, async () => {
    await bumpDaily(dayKey(new Date(now)), { lessons: 1 });
    const known = keepReview((await db.songProgress.get(run.songId)) ?? emptySong(run.songId, now));
    let next: SongProgressRecord;
    if (run.part === 'timed') {
      next = run.slower
        ? { ...known, updatedAt: now }
        : {
            ...known,
            chordsTimedBest: withBest(known.chordsTimedBest ?? {}, run.key, run.mistakes),
            updatedAt: now,
          };
    } else if (run.part === 'chords') {
      next =
        run.mode === 'find'
          ? { ...known, chordsFoundAt: known.chordsFoundAt ?? now, updatedAt: now }
          : {
              ...known,
              chordsBest: withBest(known.chordsBest ?? {}, run.key, run.mistakes),
              updatedAt: now,
            };
    } else if (run.mode === 'find') {
      next = { ...known, foundAt: known.foundAt ?? now, resume: null, updatedAt: now };
    } else {
      // Am Stück ist auch eine Wiederholung fürs Auffrischen (D-143).
      const before = known.best[run.key];
      const review = reviewSongRun(
        songReviewOf(known),
        { mistakes: run.mistakes, cleanBefore: before !== undefined && before <= CLEAN_MAX },
        now,
      );
      next = {
        ...known,
        best: withBest(known.best, run.key, run.mistakes),
        ...(review ? { review } : {}),
        updatedAt: now,
      };
    }
    await db.songProgress.put(next);
    return next;
  });
}

/**
 * Singen im Lied (D-152): ein Durchgang ist fertig. Gemerkt wird je Art die kleinste Zahl der
 * Zeilen, die beim ersten Versuch nicht saßen; ein ganzes Lied zählt fürs Tagesziel wie eine
 * Lektion, wie die übrigen Trainer im Liederbuch.
 */
export async function recordSongSing(
  run: { songId: string; mode: SongSingMode; missed: number },
  now = Date.now(),
): Promise<SongProgressRecord> {
  return db.transaction('rw', db.songProgress, db.daily, async () => {
    await bumpDaily(dayKey(new Date(now)), { lessons: 1 });
    const known = keepReview((await db.songProgress.get(run.songId)) ?? emptySong(run.songId, now));
    const before = known.singBest?.[run.mode];
    const next: SongProgressRecord = {
      ...known,
      singBest: {
        ...known.singBest,
        [run.mode]: before === undefined ? run.missed : Math.min(before, run.missed),
      },
      updatedAt: now,
    };
    await db.songProgress.put(next);
    return next;
  });
}

/** Unterbrochenes Heraushören merken (Tonart und Abschnitt) oder mit `null` vergessen. */
export async function saveSongResume(
  songId: string,
  resume: { key: string; section: number } | null,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.songProgress, async () => {
    const known = await db.songProgress.get(songId);
    if (!known && resume === null) return;
    await db.songProgress.put({
      ...keepReview(known ?? emptySong(songId, now)),
      resume,
      updatedAt: now,
    });
  });
}

/**
 * Ein Lied, das nur wegen gemerkter Stellen (D-148) einen Eintrag hat: `updatedAt` 0, damit es
 * beim Zusammenführen nicht als jüngster Stand gilt (sonst ginge ein „Weitermachen“ verloren).
 */
function bareSong(songId: string): SongProgressRecord {
  return { songId, foundAt: null, best: {}, resume: null, updatedAt: 0 };
}

/** Ohne Fortschritt und ohne gemerkte Stellen: Der Eintrag kann weg. */
function isBare(record: SongProgressRecord): boolean {
  return (
    record.updatedAt === 0 &&
    record.foundAt === null &&
    record.resume === null &&
    Object.keys(record.best).length === 0 &&
    record.chordsFoundAt == null &&
    Object.keys(record.chordsBest ?? {}).length === 0 &&
    Object.keys(record.chordsTimedBest ?? {}).length === 0 &&
    record.review === undefined &&
    Object.keys(record.singBest ?? {}).length === 0 &&
    (record.misses ?? []).length === 0
  );
}

/** Schreibt die gemerkten Stellen eines Liedes; ein leerer Eintrag verschwindet. */
async function putMisses(record: SongProgressRecord, misses: SongMiss[]): Promise<void> {
  const next: SongProgressRecord = { ...record, misses };
  if (misses.length === 0) delete next.misses;
  if (isBare(next)) await db.songProgress.delete(next.songId);
  else await db.songProgress.put(next);
}

/** Je Werkzeug höchstens {@link MISS_MAX} Stellen: Die am längsten zurückliegenden fallen weg. */
async function capMisses(tool: SongTool): Promise<void> {
  const records = await db.songProgress.toArray();
  const all = records.flatMap((record) =>
    (record.misses ?? []).filter((m) => m.tool === tool).map((miss) => ({ record, miss })),
  );
  if (all.length <= MISS_MAX) return;
  all.sort((a, b) => a.miss.at - b.miss.at || a.record.songId.localeCompare(b.record.songId));
  const drop = new Set(all.slice(0, all.length - MISS_MAX).map((e) => e.miss));
  for (const record of new Set(all.filter((e) => drop.has(e.miss)).map((e) => e.record))) {
    await putMisses(
      record,
      (record.misses ?? []).filter((m) => !drop.has(m)),
    );
  }
}

/**
 * Daneben kommt wieder (D-148): der erste Versuch an einer Stelle ohne Klavier. Daneben merkt sie
 * sich (mit dem neuen Zeitpunkt und der Tonart, damit sie in einer anderen wiederkommt), richtig
 * löst sie. `updatedAt` bleibt, wie es war: Weitermachen, Zusammenführen und Auffrischen rechnen
 * damit.
 */
export async function noteSongLine(
  tool: SongTool,
  line: SongLine,
  passed: boolean,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.songProgress, async () => {
    const known = await db.songProgress.get(line.songId);
    const before = known?.misses ?? [];
    const kept = before.filter((m) => !sameLine(m, tool, line));
    if (passed) {
      if (known && kept.length < before.length) await putMisses(known, kept);
      return;
    }
    const miss: SongMiss = {
      tool,
      section: line.section,
      ...(line.note !== undefined ? { note: line.note } : {}),
      ...(line.key !== undefined ? { key: line.key } : {}),
      at: now,
    };
    await putMisses(known ?? bareSong(line.songId), [...kept, miss]);
    await capMisses(tool);
  });
}

// ── Speicher ─────────────────────────────────────────────────────────────────

/** Bittet den Browser, die Daten nicht automatisch zu löschen (D-015). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !('storage' in navigator)) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export type { SessionRecord };
