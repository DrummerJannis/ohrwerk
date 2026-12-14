import { Dexie, type EntityTable } from 'dexie';
import { MNEMONIC_SEEDS } from '@/content/mnemonics';
import type { Evaluation, ExerciseId, ItemKey } from '@/exercises/types';
import type { Helps } from '@/exercises/runner/session';
import type { UnitProgressData } from '@/learning/courses/types';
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

export type SessionType = 'lesson' | 'jump' | 'practice';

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

export type OhrwerkDb = Dexie & {
  attempts: EntityTable<AttemptRecord, 'id'>;
  sessions: EntityTable<SessionRecord, 'id'>;
  daily: EntityTable<DailyRecord, 'day'>;
  lessonResults: EntityTable<LessonResultRecord, 'id'>;
  unitProgress: EntityTable<UnitProgressRecord, 'unitId'>;
  mnemonics: EntityTable<MnemonicRecord, 'id'>;
};

export const DB_NAME = 'ohrwerk';
export const DB_VERSION = 1;

/** Tabellen in Backup-Reihenfolge. */
export const TABLES = [
  'attempts',
  'sessions',
  'daily',
  'lessonResults',
  'unitProgress',
  'mnemonics',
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

function createDb(): OhrwerkDb {
  const db = new Dexie(DB_NAME) as OhrwerkDb;
  // Version 1 (Phase 3). Neue Versionen bekommen eine eigene .version(n) mit Migration und Test.
  db.version(DB_VERSION).stores({
    attempts: '++id, at, day, sessionId, exercise, item',
    sessions: '++id, startedAt, type',
    daily: 'day',
    lessonResults: '++id, at, day, courseId, unitId',
    unitProgress: 'unitId, courseId',
    mnemonics: '++id, [interval+direction]',
  });
  db.on('populate', (tx) => {
    void tx.table<MnemonicRecord, number>('mnemonics').bulkAdd(seedMnemonics(Date.now()));
  });
  return db;
}

export const db = createDb();
