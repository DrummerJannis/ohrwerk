import { Dexie, type EntityTable } from 'dexie';
import { MNEMONIC_SEEDS } from '@/content/mnemonics';
import type { Evaluation, ExerciseId, ItemKey } from '@/exercises/types';
import type { Helps } from '@/exercises/runner/session';
import type { UnitProgressData } from '@/learning/courses/types';
import { replayAttempts, type SrsCard } from '@/learning/srs/srs';
import type { IntervalId } from '@/theory/intervals';

/** Jeder einzelne Versuch (auch Wiederholungen innerhalb einer Lektion). */
export interface AttemptRecord {
  id?: number;
  at: number;
  /** Kalendertag in Ortszeit ('JJJJ-MM-TT'). */
  day: string;
  sessionId: number;
  exercise: ExerciseId;
  item: ItemKey;
  question: unknown;
  answer: unknown;
  correct: boolean;
  score: number;
  rtMs: number | null;
  helps: Helps;
  confusion: Evaluation['confusion'] | null;
  /** Wiederholung einer falsch beantworteten Frage in derselben Sitzung. */
  retry: boolean;
}

export type SessionType = 'lesson' | 'jump' | 'practice' | 'daily' | 'contrast';

export interface SessionRecord {
  id?: number;
  type: SessionType;
  courseId: string | null;
  unitId: string | null;
  lessonId: string | null;
  startedAt: number;
  endedAt: number | null;
  durationMs: number;
  questions: number;
  correct: number;
  accuracy: number | null;
  passed: boolean | null;
}

/** Tagesstatistik für Streak, Tagesziel und Übungszeit. */
export interface DailyRecord {
  day: string;
  seconds: number;
  questions: number;
  correct: number;
  lessons: number;
}

export interface LessonResultRecord {
  id?: number;
  at: number;
  day: string;
  sessionId: number;
  courseId: string;
  unitId: string;
  /** '1', '2', …, 'meilenstein' oder 'springen'. */
  lessonId: string;
  title: string;
  accuracy: number;
  score: number;
  medianRtMs: number | null;
  passed: boolean;
  /** Alles stimmte, nur das Tempo-Ziel fehlte (ältere Einträge: nicht gesetzt). */
  tempoMissed?: boolean;
}

export type UnitProgressRecord = UnitProgressData;

export interface MnemonicRecord {
  id?: number;
  interval: IntervalId;
  direction: 'up' | 'down';
  title: string;
  note: string;
  /** Gemeinfreies Lied zum Anhören (folk-songs.ts) oder null. */
  song: string | null;
  preinstalled: boolean;
  createdAt: number;
}

/** Lernkarte mit FSRS-Zustand (ab Version 2). */
export type CardRecord = SrsCard;

export type MeasurementKind = 'pitchThreshold' | 'voiceRange';

/** Messungen wie die Tonhöhenschwelle, mit Verlauf (ab Version 2). */
export interface MeasurementRecord {
  id?: number;
  kind: MeasurementKind;
  at: number;
  day: string;
  /** Ergebnis, z. B. die Schwelle in Cent. */
  value: number;
  /** Einzelheiten (Durchgänge, Umkehrpunkte, Klangfarbe). */
  details: Record<string, unknown>;
}

export type OhrwerkDb = Dexie & {
  attempts: EntityTable<AttemptRecord, 'id'>;
  sessions: EntityTable<SessionRecord, 'id'>;
  daily: EntityTable<DailyRecord, 'day'>;
  lessonResults: EntityTable<LessonResultRecord, 'id'>;
  unitProgress: EntityTable<UnitProgressRecord, 'unitId'>;
  mnemonics: EntityTable<MnemonicRecord, 'id'>;
  cards: EntityTable<CardRecord, 'item'>;
  measurements: EntityTable<MeasurementRecord, 'id'>;
};

export const DB_NAME = 'ohrwerk';
export const DB_VERSION = 2;

/** Tabellen in Backup-Reihenfolge. */
export const TABLES = [
  'attempts',
  'sessions',
  'daily',
  'lessonResults',
  'unitProgress',
  'mnemonics',
  'cards',
  'measurements',
] as const;
export type TableName = (typeof TABLES)[number];

export function seedMnemonics(now: number): MnemonicRecord[] {
  return MNEMONIC_SEEDS.map((s) => ({
    interval: s.interval,
    direction: s.direction,
    title: s.title,
    note: '',
    song: s.song ?? null,
    preinstalled: true,
    createdAt: now,
  }));
}

const SCHEMA_V1 = {
  attempts: '++id, at, day, sessionId, exercise, item',
  sessions: '++id, startedAt, type',
  daily: 'day',
  lessonResults: '++id, at, day, courseId, unitId',
  unitProgress: 'unitId, courseId',
  mnemonics: '++id, [interval+direction]',
};

/** Version 2 (Phase 4): Lernkarten (FSRS) und Messungen. */
const SCHEMA_V2 = {
  ...SCHEMA_V1,
  cards: 'item, exercise, due, introducedAt',
  measurements: '++id, kind, at',
};

/** Karten aus den Versuchen von Phase 3 nachbauen, damit der Fortschritt nicht verloren geht. */
export function cardsFromAttempts(attempts: readonly AttemptRecord[]): CardRecord[] {
  const cards = replayAttempts(
    attempts.map((a) => ({
      at: a.at,
      day: a.day,
      exercise: a.exercise,
      item: a.item,
      correct: a.correct,
      rtMs: a.rtMs,
      helps: a.helps.replays + a.helps.slower + a.helps.arpeggio + a.helps.reference,
      replays: a.helps.replays + a.helps.slower + a.helps.arpeggio,
      retry: a.retry,
    })),
  );
  return [...cards.values()];
}

function createDb(): OhrwerkDb {
  const db = new Dexie(DB_NAME) as OhrwerkDb;
  // Jede neue Version bekommt eine eigene .version(n) mit Migration und Test.
  db.version(1).stores(SCHEMA_V1);
  db.version(2)
    .stores(SCHEMA_V2)
    .upgrade(async (tx) => {
      const attempts = await tx.table<AttemptRecord, number>('attempts').toArray();
      await tx.table<CardRecord, string>('cards').bulkPut(cardsFromAttempts(attempts));
    });
  db.on('populate', (tx) => {
    void tx.table<MnemonicRecord, number>('mnemonics').bulkAdd(seedMnemonics(Date.now()));
  });
  return db;
}

export const db = createDb();
