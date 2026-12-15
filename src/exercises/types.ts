import type { Musical } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import type { Rng } from '@/generators/rng';
import type { Score } from '@/theory/notation';
import type { Alignment, TapInput, TimingStats } from '@/theory/timing';

/** Kennung eines Übungstyps, z. B. `interval.identify`. */
export type ExerciseId = string;

/**
 * Eine „Karte“: das kleinste Ding, das abgefragt und bewertet wird,
 * z. B. `interval:k6:down` (kleine Sexte abwärts).
 */
export type ItemKey = string;

/** Lage, in der Fragen gestellt werden. */
export type Register = 'narrow' | 'normal' | 'wide';

export type ParamValue = string | number | boolean | readonly string[];

/**
 * Was eine Übung abfragen darf. Für alle Übungen gleich aufgebaut, damit Kurse,
 * freies Üben und später das Tagestraining dieselbe Form benutzen.
 */
export interface ExerciseConfig {
  /** Karten, die gefragt werden dürfen. */
  items: readonly ItemKey[];
  /** Karten, deren Antworten zur Auswahl stehen (Standard: `items`). */
  answerItems?: readonly ItemKey[];
  /** Klangfarben; pro Frage wird zufällig eine gewählt. */
  voices: readonly PitchedVoice[];
  register: Register;
  /** Übungsspezifische Zusatzangaben. */
  params?: Readonly<Record<string, ParamValue>>;
}

export interface GenContext {
  /** Diese Karte muss gefragt werden (Hörphase, Wiederholung, Gewichtung). */
  target?: ItemKey;
}

export interface BaseQuestion {
  item: ItemKey;
  voice: PitchedVoice;
}

/** Was zu einer Frage erklingt. Rein beschrieben, gespielt wird in der UI. */
export interface Playback {
  /** Die Frage selbst. */
  main: Musical;
  /** „Nur Referenz“: z. B. der erste Ton. */
  reference?: Musical;
  /** Ob „Arpeggiert“ sinnvoll ist (gleichzeitige Töne). */
  canArpeggiate: boolean;
  /** Tempo in BPM. */
  tempo: number;
  /**
   * Nur beim ersten Abspielen davor: z. B. Störtöne, die das Tonhöhengedächtnis löschen.
   * Wird bei „Nochmal“ nicht wiederholt.
   */
  prelude?: Musical;
  /** Automatisch abspielen, wenn die Frage erscheint (Standard: ja). Wissensfragen: nein. */
  autoPlay?: boolean;
  /** „Richtige Antwort“ nach der Frage, wenn sie anders klingt als die Frage (Standard: `main`). */
  solution?: Musical;
  /** Klingt automatisch nach der Antwort, z. B. die Auflösung einer Tonstufe zum Grundton. */
  afterAnswer?: Musical;
}

/** Antwortart `tap`: was beim Tappen erklingt und wann aufgenommen wird. */
export interface TapTask {
  /** Begleitung beim Tappen (Einzähler, Puls, Groove), Schlag 0 = Beginn. */
  backing: Musical;
  /** Tempo in BPM (Schläge = Viertel). */
  tempo: number;
  /** Tipps zählen ab diesem Schlag (davor liegt der Einzähler). */
  from: number;
  /** Aufnahme bis zu diesem Schlag, danach wird automatisch ausgewertet. */
  until: number;
  /** Eine Taste oder zwei (links: F oder linke Hälfte, rechts: J oder rechte Hälfte). */
  hands: 1 | 2;
  /** Schläge des Einzählers, zum Mitzählen angezeigt (0 = kein Einzähler). */
  countIn: number;
  /** Nach so vielen Tipps sofort auswerten (z. B. Tempo-Gedächtnis), sonst am Ende. */
  maxTaps?: number;
}

/** Antwort beim Tappen: Zeiten in Sekunden ab Schlag 0, Latenz schon abgezogen. */
export interface TapAnswer {
  taps: number[];
  /** Hand je Tipp: 0 = links, 1 = rechts. */
  hands: number[];
  input: TapInput;
  /** Abgezogene Tipp-Latenz in ms (aus dem Latenz-Assistenten, sonst 0). */
  latencyMs: number;
}

/** Eine Spur der Tapp-Grafik: Ziele und Tipps einer Hand. */
export interface TapLane {
  /** Zeiten in Sekunden ab Schlag 0. */
  targets: number[];
  taps: number[];
  alignment: Alignment;
}

/** Nach dem Tappen: alles für die Grafik „eilt oder schleppt“. */
export interface TapReview {
  lanes: TapLane[];
  /** Sichtbarer Bereich in Sekunden. */
  from: number;
  until: number;
  /** Zählzeiten und Taktanfänge in Sekunden (Raster der Grafik). */
  beats: number[];
  bars: number[];
  /** Bis zu dieser Abweichung (Sekunden) gilt ein Tipp als getroffen. */
  tolerance: number;
  stats: TimingStats | null;
  /** Tempo-Aufgaben: Zieltempo und getapptes Tempo in BPM (statt Eilen/Schleppen). */
  tempo?: { target: number; tapped: number | null };
}

export interface Evaluation {
  correct: boolean;
  /** 0–1, z. B. Anteil richtiger Schritte in einer Tonfolge. */
  score: number;
  /** Für die Verwechslungsmatrix: welche Karte wäre die gegebene Antwort gewesen? */
  confusion?: { expected: ItemKey; given: ItemKey };
}

/**
 * Wie geantwortet wird; die Oberfläche wählt danach das Eingabefeld.
 * `keyboard`: eine Taste, `chord`: mehrere Tasten zugleich, `sequence`: eine Folge von Auswahlen,
 * `melody`: Tasten der Reihe nach (eine Melodie nachspielen), `rhythm`: Rhythmus aus Bausteinen bauen,
 * `tap`: im Takt tappen (Leertaste, Touch-Fläche), `notation`: Noten aufschreiben (Melodiediktat).
 */
export type AnswerMode =
  'choice' | 'keyboard' | 'chord' | 'sequence' | 'melody' | 'rhythm' | 'tap' | 'notation';

/**
 * Reine Logik eines Übungstyps: weiß nichts von React, DOM oder AudioContext.
 * `A` ist die Form der Antwort (z. B. eine Auswahl-ID oder eine MIDI-Taste).
 * Antworten und Fragen sind reine Daten (JSON), damit sie gespeichert werden können.
 */
export interface ExerciseLogic<Q extends BaseQuestion = BaseQuestion, A = unknown> {
  id: ExerciseId;
  answerMode: AnswerMode;
  /** Antwortart je Frage, wenn eine Übung mehrere kennt (Standard: `answerMode`). */
  answerModeFor?(q: Q): AnswerMode;
  /** Alle Karten, die diese Übung grundsätzlich kennt (für Prüfungen und Tests). */
  allItems(): ItemKey[];
  /** Prüft, ob eine Karte zu dieser Übung gehört. */
  isItem(item: ItemKey): boolean;
  generate(config: ExerciseConfig, rng: Rng, ctx?: GenContext): Q;
  /** Feste, gut hörbare Beispielfrage zu einer Karte (Lernheft). */
  example(item: ItemKey): Q;
  /** Antwortmöglichkeiten bei Auswahl- und Folgen-Übungen, in Anzeigereihenfolge. */
  choices(config: ExerciseConfig, q: Q): string[];
  solution(q: Q): A;
  evaluate(q: Q, a: A): Evaluation;
  playback(q: Q): Playback;
  /** „Deine Antwort“ hörbar machen; null, wenn das nicht sinnvoll ist. */
  answerPlayback(q: Q, a: A): Musical | null;
  /** Notenbild zur Frage (z. B. Notenlesen). */
  notation?(q: Q): Score | null;
  /** Nach der Antwort: Notenbild der Lösung und der Antwort (z. B. Rhythmusdiktat). */
  review?(q: Q, a: unknown): { solution: Score; answer: Score | null } | null;
  /** Antwortart `tap`: Begleitung, Tempo und Aufnahmefenster. */
  tapTask?(q: Q): TapTask | null;
  /** Nach dem Tappen: Ziele, Tipps und Kennzahlen für die Grafik. */
  tapReview?(q: Q, a: unknown): TapReview | null;
  /** Ähnlichkeit zweier Karten (0–1) für Kontrastpaare und „verwandte“ Karten. */
  similarity(a: ItemKey, b: ItemKey): number;
  /** Reaktionszeit in ms, unter der eine richtige Antwort als „schnell“ gilt. */
  rtThresholdMs(q: Q): number;
  /** Unterstützt die Übung eine Hörphase (Beispiele mit Namen)? */
  supportsHearing: boolean;
}

/** Eine beliebige Übung (für Registry und Runner). */
export type AnyExercise = ExerciseLogic;

/** Antwortart einer konkreten Frage. */
export function answerModeOf(logic: AnyExercise, q: BaseQuestion): AnswerMode {
  return logic.answerModeFor?.(q) ?? logic.answerMode;
}
