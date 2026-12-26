import type { BackupFile } from './backup';
import {
  db,
  TABLES,
  type AttemptRecord,
  type CardRecord,
  type CustomExerciseRecord,
  type DailyRecord,
  type ExamRecord,
  type LessonResultRecord,
  type MeasurementRecord,
  type MnemonicRecord,
  type SessionRecord,
  type SongProgressRecord,
  type TableName,
  type UnitProgressRecord,
} from './db';
import { dayKey } from '@/learning/streak';
import { mergeMisses } from '@/exercises/by-ear/song-misses';

/**
 * Backup mit den Daten auf diesem Gerät zusammenführen (D-117): Was es schon gibt, bleibt;
 * Neues kommt dazu. Gleiche Einträge erkennt Ohrwerk an Zeitpunkt und Inhalt, Verweise auf
 * Sitzungen werden auf die neuen Nummern umgeschrieben. Einstellungen bleiben unverändert.
 */

export interface MergeReport {
  /** Neu hinzugekommene Einträge je Tabelle. */
  added: Record<TableName, number>;
  /** Vorhandene Einträge, die mit Daten aus dem Backup ergänzt wurden. */
  updated: Record<TableName, number>;
}

const sessionKey = (s: SessionRecord) =>
  `${String(s.startedAt)}|${s.type}|${s.courseId ?? ''}|${s.lessonId ?? ''}`;
const attemptKey = (a: AttemptRecord) =>
  `${String(a.at)}|${a.exercise}|${a.item}|${String(a.retry)}`;
const resultKey = (r: LessonResultRecord) => `${String(r.at)}|${r.unitId}|${r.lessonId}`;
const mnemonicKey = (m: MnemonicRecord) => `${m.interval}|${m.direction}|${m.title}`;
const measurementKey = (m: MeasurementRecord) => `${m.kind}|${String(m.at)}`;
const examKey = (e: ExamRecord) => `${String(e.at)}|${e.examId}`;

function minOf(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

/** Fortschritt einer Einheit von zwei Geräten: bestanden ist, was irgendwo bestanden ist. */
export function mergeProgress(
  local: UnitProgressRecord,
  incoming: UnitProgressRecord,
): UnitProgressRecord {
  const completedAt = minOf(local.completedAt, incoming.completedAt ?? null);
  const learned = (p: UnitProgressRecord) => p.completedAt != null && !p.skipped;
  return {
    ...local,
    passed: [...new Set([...local.passed, ...incoming.passed])],
    completedAt,
    // Übersprungen nur, wenn die Einheit nirgends richtig gelernt wurde.
    skipped: completedAt !== null && !learned(local) && !learned(incoming),
    goldAt: minOf(local.goldAt, incoming.goldAt ?? null),
    updatedAt: Math.max(local.updatedAt, incoming.updatedAt || 0),
  };
}

/** Bestwerte je Tonart von zwei Geräten: je Tonart das bessere (kleinere) Ergebnis. */
function mergeBest(
  local: Readonly<Record<string, number>>,
  incoming: Readonly<Record<string, number>>,
): Record<string, number> {
  const best = { ...local };
  for (const [key, value] of Object.entries(incoming)) {
    const known = best[key];
    best[key] = known === undefined ? value : Math.min(known, value);
  }
  return best;
}

/**
 * Liederbuch von zwei Geräten (D-139): herausgehört ab dem früheren Zeitpunkt, je Tonart das
 * bessere Ergebnis, „Weitermachen“ vom zuletzt genutzten Gerät. Für die Begleitung (D-140) und
 * das Begleiten im Takt (D-141) genauso; fehlt sie auf beiden Geräten, fehlt sie auch danach.
 * Gemerkte Stellen (D-148) kommen von beiden Geräten zusammen, jede mit dem späteren Zeitpunkt.
 * Beim Singen (D-152) gilt je Art das bessere Ergebnis.
 */
export function mergeSongProgress(
  local: SongProgressRecord,
  incoming: SongProgressRecord,
): SongProgressRecord {
  const newer = (incoming.updatedAt || 0) > local.updatedAt ? incoming : local;
  const chordsFoundAt = minOf(local.chordsFoundAt ?? null, incoming.chordsFoundAt ?? null);
  const chordsBest = mergeBest(local.chordsBest ?? {}, incoming.chordsBest ?? {});
  const chordsTimedBest = mergeBest(local.chordsTimedBest ?? {}, incoming.chordsTimedBest ?? {});
  // Auffrischen (D-143): Es gilt der zuletzt wiederholte Stand, wie bei den Lernkarten.
  const review =
    (incoming.review?.lastReview ?? -1) > (local.review?.lastReview ?? -1)
      ? incoming.review
      : (local.review ?? incoming.review);
  const misses = mergeMisses(local.misses ?? [], incoming.misses ?? []);
  const singBest = mergeBest(local.singBest ?? {}, incoming.singBest ?? {});
  return {
    songId: local.songId,
    foundAt: minOf(local.foundAt, incoming.foundAt),
    best: mergeBest(local.best, incoming.best),
    resume: newer.resume,
    ...(chordsFoundAt !== null ? { chordsFoundAt } : {}),
    ...(Object.keys(chordsBest).length > 0 ? { chordsBest } : {}),
    ...(Object.keys(chordsTimedBest).length > 0 ? { chordsTimedBest } : {}),
    ...(review ? { review } : {}),
    ...(misses.length > 0 ? { misses } : {}),
    ...(Object.keys(singBest).length > 0 ? { singBest } : {}),
    updatedAt: Math.max(local.updatedAt, incoming.updatedAt || 0),
  };
}

/** Von zwei Ständen einer Lernkarte gilt der zuletzt wiederholte (FSRS-Zustand am Stück). */
export function pickCard(local: CardRecord, incoming: CardRecord): CardRecord {
  const newer = (incoming.lastReview ?? -1) > (local.lastReview ?? -1) ? incoming : local;
  return { ...newer, introducedAt: Math.min(local.introducedAt, incoming.introducedAt) };
}

function emptyReport(): MergeReport {
  const zero = () => Object.fromEntries(TABLES.map((t) => [t, 0])) as Record<TableName, number>;
  return { added: zero(), updated: zero() };
}

function withoutId<T extends { id?: number }>(row: T): T {
  const copy = { ...row };
  delete copy.id;
  return copy;
}

export async function mergeBackup(file: BackupFile): Promise<MergeReport> {
  const report = emptyReport();
  const data = file.data as unknown as {
    attempts: AttemptRecord[];
    sessions: SessionRecord[];
    daily: DailyRecord[];
    lessonResults: LessonResultRecord[];
    unitProgress: UnitProgressRecord[];
    mnemonics: MnemonicRecord[];
    cards: CardRecord[];
    measurements: MeasurementRecord[];
    exams: ExamRecord[];
    customExercises: CustomExerciseRecord[];
    songProgress: SongProgressRecord[];
  };

  await db.transaction(
    'rw',
    TABLES.map((t) => db.table(t)),
    async () => {
      // Zuwächse je Tag aus neu hinzugekommenen Einträgen (für Tage, die es hier schon gibt).
      const growth = new Map<string, Omit<DailyRecord, 'day'>>();
      const grow = (day: string, change: Partial<Omit<DailyRecord, 'day'>>) => {
        const g = growth.get(day) ?? { seconds: 0, questions: 0, correct: 0, lessons: 0 };
        growth.set(day, {
          seconds: g.seconds + (change.seconds ?? 0),
          questions: g.questions + (change.questions ?? 0),
          correct: g.correct + (change.correct ?? 0),
          lessons: g.lessons + (change.lessons ?? 0),
        });
      };

      // Sitzungen zuerst: Ihre neuen Nummern brauchen Versuche, Lektionen und Prüfungen.
      const sessionIds = new Map<number, number>();
      const knownSessions = new Map(
        (await db.sessions.toArray()).map((s) => [sessionKey(s), s.id] as const),
      );
      for (const s of data.sessions) {
        const known = knownSessions.get(sessionKey(s));
        if (known !== undefined) {
          if (s.id !== undefined) sessionIds.set(s.id, known);
          continue;
        }
        const id = await db.sessions.add(withoutId(s));
        if (id === undefined) throw new Error('Sitzung konnte nicht übernommen werden');
        knownSessions.set(sessionKey(s), id);
        if (s.id !== undefined) sessionIds.set(s.id, id);
        report.added.sessions += 1;
        if (s.endedAt != null) {
          const day = dayKey(new Date(s.endedAt));
          grow(day, { seconds: Math.round((s.durationMs || 0) / 1000) });
          // Ein beendetes Tagestraining und ein ganzes Lied im Liederbuch zählen wie eine Lektion.
          if (s.type === 'daily' && s.questions > 0) grow(day, { lessons: 1 });
          if (s.type === 'songbook' && s.passed === true) grow(day, { lessons: 1 });
        }
      }
      const mapSession = (id: number) => sessionIds.get(id) ?? 0;

      const knownAttempts = new Set((await db.attempts.toArray()).map(attemptKey));
      const newAttempts: AttemptRecord[] = [];
      for (const a of data.attempts) {
        const key = attemptKey(a);
        if (knownAttempts.has(key)) continue;
        knownAttempts.add(key);
        newAttempts.push({ ...withoutId(a), sessionId: mapSession(a.sessionId) });
        grow(a.day, { questions: 1, correct: a.correct ? 1 : 0 });
      }
      await db.attempts.bulkAdd(newAttempts);
      report.added.attempts = newAttempts.length;

      const knownResults = new Set((await db.lessonResults.toArray()).map(resultKey));
      const newResults: LessonResultRecord[] = [];
      for (const r of data.lessonResults) {
        const key = resultKey(r);
        if (knownResults.has(key)) continue;
        knownResults.add(key);
        newResults.push({ ...withoutId(r), sessionId: mapSession(r.sessionId) });
        grow(r.day, { lessons: 1 });
      }
      await db.lessonResults.bulkAdd(newResults);
      report.added.lessonResults = newResults.length;

      const knownExams = new Set((await db.exams.toArray()).map(examKey));
      const newExams = data.exams
        .filter((e) => !knownExams.has(examKey(e)))
        .map((e) => ({ ...withoutId(e), sessionId: mapSession(e.sessionId) }));
      await db.exams.bulkAdd(newExams);
      report.added.exams = newExams.length;

      const knownMeasurements = new Set((await db.measurements.toArray()).map(measurementKey));
      const newMeasurements = data.measurements
        .filter((m) => !knownMeasurements.has(measurementKey(m)))
        .map(withoutId);
      await db.measurements.bulkAdd(newMeasurements);
      report.added.measurements = newMeasurements.length;

      const knownMnemonics = new Set((await db.mnemonics.toArray()).map(mnemonicKey));
      const newMnemonics = data.mnemonics
        .filter((m) => !knownMnemonics.has(mnemonicKey(m)))
        .map(withoutId);
      await db.mnemonics.bulkAdd(newMnemonics);
      report.added.mnemonics = newMnemonics.length;

      // Eigene Übungen: gleiche Entstehungszeit = dieselbe Übung, der neuere Stand gilt.
      const customs = new Map(
        (await db.customExercises.toArray()).map((c) => [c.createdAt, c] as const),
      );
      for (const c of data.customExercises) {
        const known = customs.get(c.createdAt);
        if (!known) {
          await db.customExercises.add(withoutId(c));
          report.added.customExercises += 1;
        } else if (c.updatedAt > known.updatedAt && known.id !== undefined) {
          await db.customExercises.put({ ...c, id: known.id });
          report.updated.customExercises += 1;
        }
      }

      for (const p of data.songProgress) {
        const known = await db.songProgress.get(p.songId);
        if (!known) {
          await db.songProgress.put(p);
          report.added.songProgress += 1;
          continue;
        }
        const merged = mergeSongProgress(known, p);
        if (JSON.stringify(merged) !== JSON.stringify(known)) {
          await db.songProgress.put(merged);
          report.updated.songProgress += 1;
        }
      }

      for (const p of data.unitProgress) {
        const known = await db.unitProgress.get(p.unitId);
        if (!known) {
          await db.unitProgress.put(p);
          report.added.unitProgress += 1;
          continue;
        }
        const merged = mergeProgress(known, p);
        if (JSON.stringify(merged) !== JSON.stringify(known)) {
          await db.unitProgress.put(merged);
          report.updated.unitProgress += 1;
        }
      }

      for (const c of data.cards) {
        const known = await db.cards.get(c.item);
        if (!known) {
          await db.cards.put(c);
          report.added.cards += 1;
          continue;
        }
        const chosen = pickCard(known, c);
        if (JSON.stringify(chosen) !== JSON.stringify(known)) {
          await db.cards.put(chosen);
          report.updated.cards += 1;
        }
      }

      // Tage: fehlende aus dem Backup übernehmen, vorhandene um die neuen Einträge ergänzen.
      const incomingDays = new Map(data.daily.map((d) => [d.day, d] as const));
      const days = new Set([...incomingDays.keys(), ...growth.keys()]);
      for (const day of days) {
        const known = await db.daily.get(day);
        if (!known) {
          const fromFile = incomingDays.get(day);
          const g = growth.get(day);
          await db.daily.put(
            fromFile
              ? { ...fromFile, correct: fromFile.correct || 0 }
              : { day, seconds: 0, questions: 0, correct: 0, lessons: 0, ...g },
          );
          report.added.daily += 1;
          continue;
        }
        const g = growth.get(day);
        if (!g) continue;
        await db.daily.put({
          day,
          seconds: known.seconds + g.seconds,
          questions: known.questions + g.questions,
          correct: known.correct + g.correct,
          lessons: known.lessons + g.lessons,
        });
        report.updated.daily += 1;
      }
    },
  );
  return report;
}
