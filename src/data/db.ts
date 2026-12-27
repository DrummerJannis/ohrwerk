import { Dexie, type EntityTable } from 'dexie';
import { MNEMONIC_SEEDS } from '@/content/mnemonics';
import type { LoopGap, RecordingLoop, RecordingSection } from '@/audio/recording/loop';
import type { PitchedVoice } from '@/audio/types';
import type { SongMiss } from '@/exercises/by-ear/song-misses';
import type { SongSingMode } from '@/exercises/by-ear/song-progress';
import type { Evaluation, ExerciseId, ItemKey, ParamValue, Register } from '@/exercises/types';
import type { Helps } from '@/exercises/runner/session';
import type { Certainty, Confusion } from '@/learning/certainty';
import type { UnitProgressData } from '@/learning/courses/types';
import type { ExamProfile, PartScore } from '@/learning/exam';
import { replayAttempts, type SrsCard, type SrsMemory } from '@/learning/srs/srs';
import type { IntervalId } from '@/theory/intervals';
import type { KeyRef } from '@/theory/keys';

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
  /** Zurückgenommene oder ausgetauschte Eingaben vor „Prüfen“ (D-137). Fehlt bei Antworten per Antippen. */
  changes?: number;
  /** Sicherheit, abgeleitet aus den Umentscheidungen (D-137). */
  certainty?: Certainty;
  /** Verworfene falsche Antworten: leichte Verwechslungen für die Kontrast-Drills (D-137). */
  wavered?: Confusion[];
}

export type SessionType =
  | 'lesson'
  | 'jump'
  | 'practice'
  | 'daily'
  | 'contrast'
  | 'exam'
  | 'custom'
  | 'placement'
  | 'songbook'
  /** Heraushören (D-142): nur Übungszeit, ohne Fragen. */
  | 'transcribe'
  /** Improvisieren (D-155): nur Übungszeit, ohne Fragen. */
  | 'improvise'
  /** Echo (D-156): nur Übungszeit, ohne Fragen. */
  | 'echo';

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

/** Ergebnis einer Prüfung (frei oder im Kurs „Prüfungsvorbereitung“), ab Version 3. */
export interface ExamRecord {
  id?: number;
  at: number;
  day: string;
  sessionId: number;
  /** Profil der freien Prüfung oder Kennung der Kurslektion. */
  examId: string;
  profile: ExamProfile;
  title: string;
  courseId: string | null;
  unitId: string | null;
  lessonId: string | null;
  /** Probelauf (mit Rückmeldung) oder echte Prüfungsbedingungen. */
  conditions: 'exam' | 'trial';
  share: number;
  grade: number;
  passed: boolean;
  timedOut: boolean;
  durationMs: number;
  parts: PartScore[];
}

/** Ein Teil einer eigenen Übung: eine Übung mit ausgewählten Karten. */
export interface CustomPart {
  exercise: ExerciseId;
  items: ItemKey[];
  params?: Record<string, ParamValue>;
}

/** Eigene, gespeicherte Übung (ab Version 3). */
export interface CustomExerciseRecord {
  id?: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  lastUsedAt: number | null;
  /** Gewählte Einheiten (`${kurs}.${slug}`) und abgewählte Karten, zum Bearbeiten. */
  units: string[];
  excluded: ItemKey[];
  /** Fertige Teile zum Starten (bleiben gültig, auch wenn sich Kurse ändern). */
  parts: CustomPart[];
  questions: number;
  /** Höchstzahl „Nochmal“ je Frage; null = unbegrenzt. */
  maxReplays: number | null;
  retryWrong: boolean;
  voices: PitchedVoice[];
  register: Register;
}

/** Liederbuch (ab Version 4, D-139): Fortschritt je Lied. */
export interface SongProgressRecord {
  songId: string;
  /** Zum ersten Mal ganz herausgehört (Ton für Ton), sonst null. */
  foundAt: number | null;
  /** „Am Stück“: wenigste Fehler je Tonart (Schlüssel wie „C“, „Fs“, „Bb“). */
  best: Record<string, number>;
  /** Unterbrochenes Heraushören: Tonart und Abschnitt (ab 0), sonst null. */
  resume: { key: string; section: number } | null;
  /** Begleiten (D-140): Akkorde zum ersten Mal ganz herausgehört, sonst null oder fehlt. */
  chordsFoundAt?: number | null;
  /** Begleiten aus dem Kopf: wenigste Fehler und Hilfen je Tonart (fehlt, solange keins). */
  chordsBest?: Record<string, number>;
  /** Im Takt begleiten (D-141): wenigste Wackler je Tonart (fehlt, solange keins). */
  chordsTimedBest?: Record<string, number>;
  /**
   * Auffrischen (D-143): Gedächtnisstand nach FSRS, seit das Lied am Stück sitzt. Fehlt bei
   * Liedern, die noch nicht sitzen oder seit D-143 noch nicht am Stück gespielt wurden.
   */
  review?: SrsMemory;
  /**
   * Daneben kommt wieder (D-148): Stellen der Werkzeuge ohne Klavier, die beim ersten Versuch
   * danebenlagen. Fehlt, solange keine wiederkommt. Ein Lied, das nur deshalb einen Eintrag hat,
   * steht mit `updatedAt` 0 da; der Eintrag verschwindet, sobald nichts mehr wiederkommt.
   */
  misses?: SongMiss[];
  /**
   * Singen im Lied (D-152): wenigste Zeilen, die beim ersten Versuch nicht saßen, je Art
   * (nachgesungen, aus dem Kopf). Gilt für alle Tonarten: Singen hängt nicht an der Tonart wie das
   * Spielen am Klavier. Fehlt, solange nicht gesungen wurde.
   */
  singBest?: Partial<Record<SongSingMode, number>>;
  /** Zuletzt im Liederbuch geübt. Gemerkte Stellen (D-148) ändern es nicht. */
  updatedAt: number;
}

/** Heraushören (D-142): eine eigene Aufnahme. Die Datei selbst liegt in `recordingFiles`. */
export interface RecordingRecord {
  id?: number;
  name: string;
  /** MIME-Typ und Größe der Datei. */
  type: string;
  size: number;
  /** Länge in Sekunden. */
  duration: number;
  createdAt: number;
  /** Zuletzt geöffnet: Die Liste zeigt die jüngsten zuerst. */
  openedAt: number;
  /**
   * Spitzenwerte (0–1) für die Wellenform. null: Der Browser kann sie nicht berechnen, oder das
   * Stück ist dafür zu lang. Fehlt, solange es noch nicht versucht wurde.
   */
  peaks?: number[] | null;
  /** Gespeicherte Abschnitte, z. B. „Refrain“. */
  sections: RecordingSection[];
  /** Zuletzt gehörte Stelle, Tempo und Schleife: Beim nächsten Öffnen geht es dort weiter. */
  position: number;
  rate: number;
  loop: RecordingLoop | null;
  looping: boolean;
  gap: LoopGap;
  notes: string;
  /**
   * Tonart, die du für die Aufnahme festgelegt hast (D-177). Fehlt oder null: noch offen. Beim
   * Lesen geprüft (`savedKey`), nur eine der 24 Tonarten der Auswahl zählt.
   */
  key?: KeyRef | null;
  /**
   * Getipptes Tempo der Aufnahme in Schlägen pro Minute, aufs Original zurückgerechnet (D-179).
   * Fehlt oder null: noch nicht getippt. Beim Lesen geprüft (`savedBpm`).
   */
  bpm?: number | null;
}

/** Die Datei zu einer Aufnahme: eigene Tabelle, damit Änderungen am Stand sie nicht neu schreiben. */
export interface RecordingFileRecord {
  id: number;
  blob: Blob;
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
  exams: EntityTable<ExamRecord, 'id'>;
  customExercises: EntityTable<CustomExerciseRecord, 'id'>;
  songProgress: EntityTable<SongProgressRecord, 'songId'>;
  recordings: EntityTable<RecordingRecord, 'id'>;
  recordingFiles: EntityTable<RecordingFileRecord, 'id'>;
};

export const DB_NAME = 'ohrwerk';
export const DB_VERSION = 5;
/**
 * Stand der gesicherten Tabellen im Backup. Steigt nur, wenn sich eine Tabelle in {@link TABLES}
 * ändert: Version 5 hat nur Aufnahmen dazubekommen, die nicht ins Backup gehören (D-142). So
 * lesen auch ältere Fassungen von Ohrwerk neue Backups.
 */
export const BACKUP_SCHEMA = 4;

/** Tabellen in Backup-Reihenfolge. Aufnahmen zum Heraushören fehlen bewusst (D-142). */
export const TABLES = [
  'attempts',
  'sessions',
  'daily',
  'lessonResults',
  'unitProgress',
  'mnemonics',
  'cards',
  'measurements',
  'exams',
  'customExercises',
  'songProgress',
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

/** Version 3 (Phase 12): Prüfungsergebnisse und eigene Übungen. */
const SCHEMA_V3 = {
  ...SCHEMA_V2,
  exams: '++id, at, examId',
  customExercises: '++id, updatedAt',
};

/** Version 4 (D-139): Fortschritt im Liederbuch. */
const SCHEMA_V4 = {
  ...SCHEMA_V3,
  songProgress: 'songId, updatedAt',
};

/** Version 5 (D-142): eigene Aufnahmen zum Heraushören, Stand und Datei getrennt. */
const SCHEMA_V5 = {
  ...SCHEMA_V4,
  recordings: '++id, openedAt',
  recordingFiles: 'id',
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
      certainty: a.certainty,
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
  // Version 3 fügt nur leere Tabellen hinzu, vorhandene Daten bleiben unverändert.
  db.version(3).stores(SCHEMA_V3);
  // Version 4 fügt ebenfalls nur eine leere Tabelle hinzu.
  db.version(4).stores(SCHEMA_V4);
  // Version 5 fügt zwei leere Tabellen hinzu, ohne Migration.
  db.version(5).stores(SCHEMA_V5);
  db.on('populate', (tx) => {
    void tx.table<MnemonicRecord, number>('mnemonics').bulkAdd(seedMnemonics(Date.now()));
  });
  return db;
}

export const db = createDb();
