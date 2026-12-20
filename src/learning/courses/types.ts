import type { PitchedVoice } from '@/audio/types';
import type { ExamConditions, ExamPart, ExamProfile } from '@/learning/exam';
import type { ExerciseId, ItemKey, ParamValue, Register } from '@/exercises/types';

export type CourseId = string;
export type SectionNumber = 1 | 2 | 3 | 4 | 5 | 6;

/** Art einer Lektion; bestimmt Ablauf und Bestehensgrenze. */
export type LessonKind = 'intro' | 'practice' | 'vary' | 'mix' | 'tempo' | 'milestone';

/** Ein Hörbeispiel im Lernheft. */
export interface BookletExample {
  item: ItemKey;
  /** Zusatztext, z. B. „c¹ → g¹“. Sonst nur der Name der Karte. */
  note?: string;
}

/** Ein Bildschirm zum Nachlesen: was neu ist, Hörbeispiele, Merkhilfe, typische Verwechslung. */
export interface Booklet {
  intro: readonly string[];
  examples: readonly BookletExample[];
  tip: string;
  confusion?: string;
}

/** Eine Lektion mit eigenem Aufbau (Mitmach-Einheiten, Blitzrunde). */
export interface StageDef {
  kind: LessonKind;
  title: string;
  items: readonly ItemKey[];
  answerItems?: readonly ItemKey[];
  questions?: number;
  register?: Register;
  voices?: readonly PitchedVoice[];
  params?: Readonly<Record<string, ParamValue>>;
  rtGoalMs?: number;
  /** Diese Karten zuerst mit Namen vorspielen. */
  hearing?: boolean;
}

/** Eine Lektion einer Prüfungs-Einheit: Probelauf oder Prüfung über (einige) Teile. */
export interface ExamLessonDef {
  title: string;
  /** Probelauf: Rückmeldung nach jeder Frage, kein Zeitlimit, eine Wiederholung mehr. */
  trial: boolean;
  /** Nur diese Teile (Kennungen); Standard: alle Teile der Einheit. */
  parts?: readonly string[];
  /** Weniger Fragen je Teil als in der Prüfung (z. B. ein kurzer Probelauf). */
  questions?: Readonly<Record<string, number>>;
}

/** Prüfungs-Einheit im Kurs „Prüfungsvorbereitung“: Teile und Lektionen (die letzte prüft). */
export interface ExamUnitDef {
  profile: ExamProfile;
  parts: readonly ExamPart[];
  lessons: readonly ExamLessonDef[];
}

/** Fertig gebaute Prüfungslektion. */
export interface ExamLessonSpec {
  profile: ExamProfile;
  parts: readonly ExamPart[];
  conditions: ExamConditions;
}

export interface UnitRef {
  course: CourseId;
  unit: string;
}

/**
 * Eine Einheit: ein Thema mit Lernheft, Lektionen und Meilenstein.
 * - `standard`: Kennenlernen, Üben, Variieren, Mischen, Tempo, Meilenstein.
 * - `review`: (Kennenlernen), dreimal Mischen, Tempo, Meilenstein.
 * - `custom`: eigene Lektionsfolge in `stages` (die letzte ist der Meilenstein).
 */
export interface UnitDef {
  /** Stabile Kennung innerhalb des Kurses, z. B. `r4-r5-up`. */
  slug: string;
  title: string;
  /** „Was du lernst“ in einem Satz. */
  summary: string;
  section: SectionNumber;
  exercise: ExerciseId;
  kind: 'standard' | 'review' | 'custom';
  /** Was in dieser Einheit neu ist. */
  newItems: readonly ItemKey[];
  /** Große Einheiten: Gruppen für die Kennenlernen-Lektionen (Standard: je 4 der Reihe nach). */
  introGroups?: readonly (readonly ItemKey[])[];
  /** Bekannte Karten, die beim Üben mitkommen (Standard: die ähnlichsten). */
  related?: readonly ItemKey[];
  /** Was gemischt wird (Standard: alles Bisherige derselben Übung plus Neues). */
  pool?: readonly ItemKey[];
  params?: Readonly<Record<string, ParamValue>>;
  /** Zeitziel für Tempo-Lektionen (Standard: Schwelle der Übung). */
  tempoGoalMs?: number;
  stages?: readonly StageDef[];
  requires?: readonly UnitRef[];
  /**
   * Gilt für alle Lektionen der Einheit, z. B. Absolutes Gehör nur mit Klavier in einer Lage,
   * Intonation nur mit gehaltenen Klängen.
   */
  fixed?: { register?: Register; voices?: readonly PitchedVoice[] };
  /**
   * Wie oft der Meilenstein wiederholt abgespielt werden darf (Standard: 1). Diktate brauchen
   * mehr, wie in der Aufnahmeprüfung.
   */
  milestoneReplays?: number;
  /** Strengere Bestehensgrenzen (Standard: Lektion 80 %, Meilenstein 85 %). */
  passAt?: { lesson?: number; milestone?: number };
  /** Hinweis im Lernheft auf eine Messung (Tonhöhenschwelle, Stimmumfang). */
  measurement?: 'pitchThreshold' | 'voiceRange';
  /** Prüfungs-Einheit: Lektionen sind Probeläufe und Prüfungen mit Note (Phase 12). */
  exam?: ExamUnitDef;
  booklet: Booklet;
}

export interface CourseDef {
  id: CourseId;
  title: string;
  description: string;
  /** Kernkurse werden auf der Startseite empfohlen, Zusatzkurse nicht. */
  core: boolean;
  /**
   * Springen-Test: Fragen (Standard: 15, über mehr als drei Einheiten 20) und Wiederholungen
   * (Standard: 1). Diktate sind länger und brauchen mehr Wiederholungen.
   */
  jump?: { questions?: number; replays?: number };
  units: readonly UnitDef[];
}

/** Fertig gebaute Lektion, bereit für den Runner. */
export interface LessonSpec {
  /** '1', '2', … oder 'meilenstein'. */
  id: string;
  kind: LessonKind;
  title: string;
  exercise: ExerciseId;
  items: readonly ItemKey[];
  answerItems?: readonly ItemKey[];
  /** Gewichte je Karte (neue Karten häufiger). */
  weights?: Readonly<Record<ItemKey, number>>;
  /** 'default' = die Standard-Klangfarbe aus den Einstellungen. */
  voices: readonly PitchedVoice[] | 'default';
  register: Register;
  params?: Readonly<Record<string, ParamValue>>;
  questions: number;
  passAt: number;
  /** Karten der Hörphase in Abspielreihenfolge (leer = keine Hörphase). */
  hearing: readonly ItemKey[];
  /** Tempo-Lektion: nur „richtig und schnell“ zählt voll. */
  tempo: boolean;
  /** Zeitziel in ms; null = Schwelle der Übung. */
  rtGoalMs: number | null;
  maxReplays: number | null;
  allowSlower: boolean;
  /** Prüfungslektion: mehrere Teile, eigene Bedingungen und Note. */
  exam?: ExamLessonSpec;
}

/** Was der Lektions-Baukasten über eine Übung wissen muss. */
export interface ExerciseInfo {
  similarity(a: ItemKey, b: ItemKey): number;
  supportsHearing: boolean;
}

export type ExerciseInfoLookup = (id: ExerciseId) => ExerciseInfo;

/** Fortschritt einer Einheit, wie er gespeichert wird. */
export interface UnitProgressData {
  /** `${course}.${slug}` */
  unitId: string;
  courseId: CourseId;
  /** Bestandene Lektionen ('1', '2', …, 'meilenstein'). */
  passed: readonly string[];
  completedAt: number | null;
  /** Per Springen-Test abgeschlossen. */
  skipped: boolean;
  goldAt: number | null;
  updatedAt: number;
}

export function unitId(course: CourseId, slug: string): string {
  return `${course}.${slug}`;
}

export const SECTION_NUMBERS: readonly SectionNumber[] = [1, 2, 3, 4, 5, 6];
