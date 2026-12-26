import { cleanMisses } from '@/exercises/by-ear/song-misses';
import { SONG_SING_MODES } from '@/exercises/by-ear/song-progress';
import {
  BACKUP_SCHEMA,
  cardsFromAttempts,
  db,
  TABLES,
  type AttemptRecord,
  type TableName,
} from './db';

export const BACKUP_FORMAT = 'ohrwerk-backup';
export const BACKUP_VERSION = 1;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  /** Datenbank-Schema, aus dem die Daten stammen. */
  schema: number;
  app: string;
  exportedAt: string;
  settings: unknown;
  data: Record<TableName, Record<string, unknown>[]>;
}

export class BackupError extends Error {
  override name = 'BackupError';
}

/** Pflichtfelder je Tabelle: Zeilen ohne sie werden beim Import verworfen. */
const REQUIRED: Record<TableName, readonly (readonly [string, 'string' | 'number' | 'boolean'])[]> =
  {
    attempts: [
      ['at', 'number'],
      ['day', 'string'],
      ['exercise', 'string'],
      ['item', 'string'],
      ['correct', 'boolean'],
    ],
    sessions: [
      ['type', 'string'],
      ['startedAt', 'number'],
    ],
    daily: [
      ['day', 'string'],
      ['seconds', 'number'],
      ['questions', 'number'],
      ['lessons', 'number'],
    ],
    lessonResults: [
      ['at', 'number'],
      ['day', 'string'],
      ['courseId', 'string'],
      ['unitId', 'string'],
      ['lessonId', 'string'],
      ['passed', 'boolean'],
    ],
    unitProgress: [
      ['unitId', 'string'],
      ['courseId', 'string'],
    ],
    mnemonics: [
      ['interval', 'string'],
      ['direction', 'string'],
      ['title', 'string'],
    ],
    cards: [
      ['item', 'string'],
      ['exercise', 'string'],
      ['due', 'number'],
      ['stability', 'number'],
      ['difficulty', 'number'],
      ['state', 'string'],
    ],
    measurements: [
      ['kind', 'string'],
      ['at', 'number'],
      ['value', 'number'],
    ],
    exams: [
      ['at', 'number'],
      ['examId', 'string'],
      ['profile', 'string'],
      ['share', 'number'],
      ['grade', 'number'],
      ['passed', 'boolean'],
    ],
    customExercises: [
      ['name', 'string'],
      ['questions', 'number'],
      ['createdAt', 'number'],
    ],
    songProgress: [
      ['songId', 'string'],
      ['updatedAt', 'number'],
    ],
  };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Listen, die eine Zeile zusätzlich braucht (Teile einer Prüfung oder eigenen Übung). */
const REQUIRED_LISTS: Partial<Record<TableName, readonly string[]>> = {
  unitProgress: ['passed'],
  exams: ['parts'],
  customExercises: ['parts', 'voices', 'units', 'excluded'],
};

/** Objekte, die eine Zeile zusätzlich braucht. */
const REQUIRED_RECORDS: Partial<Record<TableName, readonly string[]>> = {
  attempts: ['helps'],
  songProgress: ['best'],
};

const CERTAINTIES: ReadonlySet<unknown> = new Set(['sure', 'hesitant', 'unsure']);

const isConfusion = (value: unknown) =>
  isRecord(value) && typeof value.expected === 'string' && typeof value.given === 'string';

/**
 * Optionale Felder eines Versuchs (Sicherheit, D-137), die nicht passen, fallen weg; der Versuch
 * selbst bleibt. So bricht eine fremde oder beschädigte Datei später keine Auswertung.
 */
function cleanAttempt(row: Record<string, unknown>): Record<string, unknown> {
  const { changes, certainty, wavered, ...rest } = row;
  return {
    ...rest,
    ...(typeof changes === 'number' && Number.isInteger(changes) && changes >= 0
      ? { changes }
      : {}),
    ...(CERTAINTIES.has(certainty) ? { certainty } : {}),
    ...(Array.isArray(wavered) && wavered.every(isConfusion) ? { wavered } : {}),
  };
}

/** Bestwerte je Tonart: nur ganze Fehlerzahlen ab 0. */
function cleanBest(value: Record<string, unknown>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] >= 0,
    ),
  );
}

const MEMORY_STATES: ReadonlySet<unknown> = new Set(['new', 'learning', 'review', 'relearning']);

/** Gedächtnisstand eines Liedes (Auffrischen, D-143): nur mit allen Werten, sonst fällt er weg. */
function isSongReview(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const numbers = ['due', 'stability', 'difficulty', 'scheduledDays', 'reps', 'lapses'];
  return (
    numbers.every((key) => typeof value[key] === 'number' && Number.isFinite(value[key])) &&
    MEMORY_STATES.has(value.state) &&
    (value.lastReview === null || typeof value.lastReview === 'number') &&
    (value.lastReviewDay === null || typeof value.lastReviewDay === 'string')
  );
}

/** Singen im Lied (D-152): nur die beiden Arten mit Zeilenzahlen ab 0. */
function cleanSingBest(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const best = cleanBest(value);
  return Object.fromEntries(
    Object.entries(best).filter(([mode]) => (SONG_SING_MODES as readonly string[]).includes(mode)),
  );
}

/**
 * Liederbuch (D-139): Nur Fehlerzahlen ab 0 zählen als Bestwert, ein kaputtes „Weitermachen“
 * fällt weg. Das Lied selbst bleibt. Die Begleitung (D-140, D-141), der Auffrisch-Plan (D-143),
 * die gemerkten Stellen (D-148) und das Singen (D-152) sind freiwillig: Was nicht passt, fällt
 * weg.
 */
function cleanSongProgress(row: Record<string, unknown>): Record<string, unknown> {
  const { chordsFoundAt, chordsBest, chordsTimedBest, review, misses, singBest, ...rest } = row;
  const again = cleanMisses(misses);
  const best = cleanBest(row.best as Record<string, unknown>);
  const chords = isRecord(chordsBest) ? cleanBest(chordsBest) : {};
  const timed = isRecord(chordsTimedBest) ? cleanBest(chordsTimedBest) : {};
  const sing = cleanSingBest(singBest);
  const resume = row.resume;
  const validResume =
    isRecord(resume) &&
    typeof resume.key === 'string' &&
    typeof resume.section === 'number' &&
    Number.isInteger(resume.section) &&
    resume.section >= 0;
  return {
    ...rest,
    foundAt: typeof row.foundAt === 'number' ? row.foundAt : null,
    best,
    resume: validResume ? { key: resume.key, section: resume.section } : null,
    ...(typeof chordsFoundAt === 'number' ? { chordsFoundAt } : {}),
    ...(Object.keys(chords).length > 0 ? { chordsBest: chords } : {}),
    ...(Object.keys(timed).length > 0 ? { chordsTimedBest: timed } : {}),
    ...(isSongReview(review) ? { review } : {}),
    ...(again.length > 0 ? { misses: again } : {}),
    ...(Object.keys(sing).length > 0 ? { singBest: sing } : {}),
  };
}

function validRow(table: TableName, row: unknown): row is Record<string, unknown> {
  if (!isRecord(row)) return false;
  if (!(REQUIRED_RECORDS[table] ?? []).every((key) => isRecord(row[key]))) return false;
  if (!(REQUIRED_LISTS[table] ?? []).every((key) => Array.isArray(row[key]))) return false;
  return REQUIRED[table].every(([key, type]) => typeof row[key] === type);
}

/** Exportiert alle Daten und Einstellungen. */
export async function createBackup(settings: unknown, app: string): Promise<BackupFile> {
  const data = {} as BackupFile['data'];
  await db.transaction(
    'r',
    TABLES.map((t) => db.table(t)),
    async () => {
      for (const table of TABLES) {
        data[table] = (await db.table(table).toArray()) as Record<string, unknown>[];
      }
    },
  );
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schema: BACKUP_SCHEMA,
    app,
    exportedAt: new Date().toISOString(),
    settings,
    data,
  };
}

/** Geprüftes Backup, dazu die Zahl verworfener (beschädigter) Zeilen. */
export interface ParsedBackup extends BackupFile {
  dropped: number;
}

/** Liest und prüft eine Backup-Datei. Wirft BackupError bei ungültigem Inhalt. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('Die Datei ist kein gültiges JSON.');
  }
  if (!isRecord(raw) || raw.format !== BACKUP_FORMAT) {
    throw new BackupError('Die Datei ist kein Ohrwerk-Backup.');
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    throw new BackupError('Das Backup stammt aus einer neueren Version von Ohrwerk.');
  }
  if (typeof raw.schema !== 'number' || raw.schema > BACKUP_SCHEMA) {
    throw new BackupError('Das Backup stammt aus einer neueren Version von Ohrwerk.');
  }
  if (!isRecord(raw.data)) throw new BackupError('Im Backup fehlen die Daten.');
  const source = raw.data;
  const data = {} as BackupFile['data'];
  let dropped = 0;
  for (const table of TABLES) {
    const rows: unknown = source[table];
    const valid = Array.isArray(rows) ? rows.filter((r) => validRow(table, r)) : [];
    data[table] =
      table === 'attempts'
        ? valid.map(cleanAttempt)
        : table === 'songProgress'
          ? valid.map(cleanSongProgress)
          : valid;
    if (Array.isArray(rows)) dropped += rows.length - data[table].length;
  }
  // Backups aus Phase 3 (Schema 1) haben noch keine Lernkarten: aus den Versuchen nachbauen.
  if (raw.schema < 2 && data.cards.length === 0) {
    const attempts = data.attempts.filter((a) => isRecord(a.helps)) as unknown as AttemptRecord[];
    data.cards = cardsFromAttempts(attempts) as unknown as Record<string, unknown>[];
  }
  return {
    format: BACKUP_FORMAT,
    version: raw.version,
    schema: raw.schema,
    app: typeof raw.app === 'string' ? raw.app : '',
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    settings: raw.settings,
    data,
    dropped,
  };
}

/** Ersetzt alle Daten auf diesem Gerät durch das Backup (in einem Schritt). */
export async function restoreBackup(file: BackupFile): Promise<void> {
  await db.transaction(
    'rw',
    TABLES.map((t) => db.table(t)),
    async () => {
      for (const table of TABLES) {
        await db.table(table).clear();
        if (file.data[table].length > 0) await db.table(table).bulkAdd(file.data[table]);
      }
    },
  );
}

export function backupFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `ohrwerk-backup-${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
