import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PITCHED_VOICES, type PitchedVoice } from '@/audio/types';
import type { IntervalNameStyle } from '@/theory/intervals';
import type { NoteNaming, OctaveNotation } from '@/theory/names';
import type { HarmonySystem } from '@/theory/harmony';
import type { MinorSolfege } from '@/theory/solfege';
import { DAILY_MINUTES, type DailyMinutes } from '@/learning/daily';
import { DAILY_GOALS, type DailyGoal } from '@/learning/streak';
import { TAP_INPUTS, TAP_LATENCY_RANGE, type TapInput } from '@/theory/timing';
import { WRONG_NOTE_LEVELS, type WrongNoteLevel } from '@/exercises/by-ear/wrong-note-level';
import { SONG_DEGREES_LEVELS, type SongDegreesLevel } from '@/exercises/by-ear/song-degrees-level';
import {
  SONG_INTERVAL_LEVELS,
  type SongIntervalLevel,
} from '@/exercises/by-ear/song-interval-level';
import {
  SONG_RHYTHM_SOUNDS,
  SONG_RHYTHM_TEMPOS,
  type SongRhythmSound,
  type SongRhythmTempo,
} from '@/exercises/by-ear/song-rhythm-options';
import { SONG_TONIC_LEVELS, type SongTonicLevel } from '@/exercises/by-ear/song-tonic-level';
import {
  SONG_WHICH_PLACES,
  SONG_WHICH_SOUNDS,
  type SongWhichPlace,
  type SongWhichSound,
} from '@/exercises/by-ear/song-which-options';
import {
  JAM_HELPS,
  JAM_KEYS,
  JAM_STYLES,
  JAM_TEMPOS,
  type JamHelp,
  type JamKey,
  type JamStyle,
  type JamTempo,
} from '@/exercises/by-ear/jam-options';
import {
  ECHO_HELPS,
  ECHO_LEVELS,
  type EchoHelp,
  type EchoLevel,
} from '@/exercises/by-ear/echo-options';

export type ThemePreference = 'dark' | 'light' | 'system';

/** Anzeige von Tonstufen: Zahlen (♭3), Solmisation (me) oder Tonnamen in der Tonart. */
export type DegreeNaming = 'numbers' | 'solfege' | 'notes';
export const DEGREE_NAMINGS: readonly DegreeNaming[] = ['numbers', 'solfege', 'notes'];
export const HARMONY_SYSTEMS: readonly HarmonySystem[] = ['roman', 'functions'];

export interface VolumeSettings {
  music: number;
  metronome: number;
  feedback: number;
}

/**
 * Einstellungen liegen in localStorage (nicht in IndexedDB), weil Farbschema und
 * Textgröße schon vor dem ersten Rendern gebraucht werden (siehe index.html, D-020).
 */
export interface Settings {
  theme: ThemePreference;
  /** Faktor für die Textgröße, 1 = 100 %. */
  fontScale: number;
  /** Animationen abschalten. Wenn false, gilt die Systemvorgabe. */
  reduceMotion: boolean;
  /** Tonnamen: deutsch (H/B), international oder Solmisation. */
  noteNaming: NoteNaming;
  /** Oktavschreibweise: deutsch (c¹) oder wissenschaftlich (C4). */
  octaveNotation: OctaveNotation;
  /** Intervallnamen lang („kleine Terz“) oder kurz („k3“). */
  intervalNames: IntervalNameStyle;
  /** Tonstufen als Zahlen, Solmisation oder Tonnamen. */
  degreeNames: DegreeNaming;
  /** Solmisation in Moll: do-basiert (Grundton = do) oder la-basiert (Grundton = la). */
  minorSolfege: MinorSolfege;
  /** Akkorde in Folgen: Stufen (I, ii, V⁷) oder Funktionstheorie (T, Sp, D⁷). */
  harmonyNames: HarmonySystem;
  /** Kammerton a¹ in Hz (415–466). */
  a4: number;
  /** Lautstärken 0–1 je Bereich. */
  volumes: VolumeSettings;
  /** Klangfarbe für Übungen, wenn nichts anderes eingestellt ist. */
  defaultVoice: PitchedVoice;
  /** Tagesziel in Lektionen. */
  dailyGoal: DailyGoal;
  /** Nach richtigen Antworten automatisch zur nächsten Frage. */
  autoAdvance: boolean;
  /** Länge des Tagestrainings in Minuten. */
  dailyMinutes: DailyMinutes;
  /**
   * Gemessene Tipp-Latenz in ms je Eingabeart (Latenz-Assistent): So viel später, als du
   * den Klick hörst, kommt dein Tipp an. Wird von jedem Tipp abgezogen.
   */
  tapLatency: Partial<Record<TapInput, number>>;
  /** Bequemer Stimmumfang (MIDI, beide inklusive) aus dem Stimmumfang-Assistenten; null = offen. */
  voiceRange: VoiceRange | null;
  /** Singen: Toleranz in Cent (±25 streng, ±50 locker). */
  singTolerance: SingTolerance;
  /** Singen: Oktave egal (z. B. eine Oktave tiefer als das Klavier). */
  singOctave: boolean;
  /** Gesangskarten im Tagestraining (aus: nur in Kursen). */
  singInDaily: boolean;
  /** Kurse, deren Karten nicht ins Tagestraining kommen (Kurs-IDs). */
  dailyExcludedCourses: string[];
  /** Themen (Übungsarten), die nicht ins Tagestraining kommen. */
  dailyExcludedTopics: string[];
  /** MIDI-Keyboard wurde verbunden: beim Start wieder verbinden (ohne neue Nachfrage). */
  midiEnabled: boolean;
  /** Gewählter MIDI-Eingang (ID); null = alle Geräte. */
  midiDevice: string | null;
  /** Töne vom MIDI-Keyboard über Ohrwerk abspielen (aus bei Keyboards mit eigenen Lautsprechern). */
  midiSound: boolean;
  /** Kurze Vibration bei richtig, falsch und am Lektionsende (nur Handys). */
  haptics: boolean;
  /** Nach einer falschen Antwort erklingt die Lösung einmal von selbst (kurze Klänge, D-135). */
  replaySolution: boolean;
  /** Nebenbei hören: Namen werden angesagt (Sprachausgabe des Geräts). */
  listenSpeak: boolean;
  /** Nebenbei hören: Dauer einer Runde in Minuten. */
  listenMinutes: ListenMinutes;
  /** Falscher Ton (D-144): Stufe der Runde. */
  wrongNoteLevel: WrongNoteLevel;
  /** Falscher Ton: Stellen mit Begleitung (wo das Lied eine hat). */
  wrongNoteChords: boolean;
  /** Stufen im Lied (D-145): welche Stufen gefragt werden. */
  songDegreesLevel: SongDegreesLevel;
  /** Stufen im Lied: Stellen mit Begleitung (wo das Lied eine hat). */
  songDegreesChords: boolean;
  /** Grundton im Lied (D-146): wie viele Töne zur Wahl stehen. */
  songTonicLevel: SongTonicLevel;
  /** Grundton im Lied: Stellen mit Begleitung (wo das Lied eine hat). */
  songTonicChords: boolean;
  /** Rhythmus im Lied (D-147): beim Klopfen nur der Puls oder auch die Melodie. */
  songRhythmSound: SongRhythmSound;
  /** Rhythmus im Lied: Tempo wie im Lied oder langsamer. */
  songRhythmTempo: SongRhythmTempo;
  /** Intervall im Lied (D-150): bis zu welchem Intervall gefragt wird. */
  songIntervalLevel: SongIntervalLevel;
  /** Intervall im Lied: Stellen mit Begleitung (wo das Lied eine hat). */
  songIntervalChords: boolean;
  /** Welches Lied? (D-153): die Stelle als Melodie, nur mit ihren Tönen oder nur im Rhythmus. */
  songWhichSound: SongWhichSound;
  /** Welches Lied?: Stellen vom Anfang des Liedes oder mittendrin. */
  songWhichPlace: SongWhichPlace;
  /** Liedseite (D-169): Noten zum Mitlesen zeigen (anfangs aus: erst hören, dann lesen). */
  songSheet: boolean;
  /** Noten zum Mitlesen: über den Noten die Stufen statt der Akkordnamen. */
  songSheetDegrees: boolean;
  /** Improvisieren (D-155): die Akkordfolge der Begleitung. */
  jamStyle: JamStyle;
  /** Improvisieren: Tonart als Dur-Grundton (Moll spielt in der Paralleltonart). */
  jamKey: JamKey;
  /** Improvisieren: ruhig, mittel oder flott. */
  jamTempo: JamTempo;
  /** Improvisieren: was die Klaviatur zeigt (Akkordtöne, Tonvorrat oder nichts). */
  jamHelp: JamHelp;
  /** Improvisieren: mit Schlagzeug. */
  jamDrums: boolean;
  /** Echo (D-156): wie schwer die Phrasen zum Nachspielen sind. Die Band teilt sich Echo mit Improvisieren. */
  echoLevel: EchoLevel;
  /** Echo: was die Klaviatur zeigt (die Tasten der Vorlage, den Tonvorrat oder nichts). */
  echoHelp: EchoHelp;
  /** Startseite: „Heute fürs Ohr“ mit Ton des Tages, Alltagsaufgabe und Abendrunde. */
  dailyHelpers: boolean;
  /** Feste Übungszeit ('HH:MM') für Kalender-Erinnerung und Startseite; null = keine. */
  practiceTime: string | null;
  /** Wochentage der Übungszeit (0 = Montag … 6 = Sonntag). */
  practiceDays: number[];
}

export interface VoiceRange {
  low: number;
  high: number;
}

export type SingTolerance = 25 | 50;
export const SING_TOLERANCES: readonly SingTolerance[] = [25, 50];

/** Rundenlängen beim Nebenbei-Hören (Minuten, als Text für die Segment-Auswahl). */
export type ListenMinutes = '3' | '5' | '10';
export const LISTEN_MINUTES: readonly ListenMinutes[] = ['3', '5', '10'];
/** Grenzen für gespeicherte Stimmumfänge (MIDI): C₁ bis c⁴. */
export const VOICE_LIMITS = { low: 24, high: 96 } as const;

export const SETTINGS_STORAGE_KEY = 'ohrwerk.settings';
export const SETTINGS_VERSION = 14;
/** Standard: Notenwerte und Pausen kommen nicht ins Tagestraining (D-130). */
export const DEFAULT_DAILY_EXCLUDED_TOPICS: readonly string[] = ['theory.rhythm'];

export const FONT_SCALE = { min: 1, max: 1.5, step: 0.1 } as const;
export const A4_RANGE = { min: 415, max: 466, default: 440 } as const;

export const DEFAULT_VOLUMES: VolumeSettings = { music: 0.85, metronome: 0.75, feedback: 0.6 };

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  fontScale: 1,
  reduceMotion: false,
  noteNaming: 'de',
  octaveNotation: 'helmholtz',
  intervalNames: 'long',
  degreeNames: 'numbers',
  minorSolfege: 'do',
  harmonyNames: 'roman',
  a4: A4_RANGE.default,
  volumes: DEFAULT_VOLUMES,
  defaultVoice: 'piano',
  dailyGoal: 2,
  autoAdvance: true,
  dailyMinutes: 15,
  tapLatency: {},
  voiceRange: null,
  singTolerance: 50,
  singOctave: true,
  singInDaily: true,
  dailyExcludedCourses: [],
  dailyExcludedTopics: [...DEFAULT_DAILY_EXCLUDED_TOPICS],
  midiEnabled: false,
  midiDevice: null,
  midiSound: true,
  haptics: true,
  replaySolution: true,
  listenSpeak: true,
  listenMinutes: '5',
  wrongNoteLevel: 'clear',
  wrongNoteChords: true,
  songDegreesLevel: 'triad',
  songDegreesChords: true,
  songTonicLevel: 'three',
  songTonicChords: false,
  songRhythmSound: 'pulse',
  songRhythmTempo: 'song',
  songIntervalLevel: 'third',
  songIntervalChords: false,
  songWhichSound: 'melody',
  songWhichPlace: 'start',
  songSheet: false,
  songSheetDegrees: false,
  jamStyle: 'pop',
  jamKey: 'C',
  jamTempo: 'medium',
  jamHelp: 'chord',
  jamDrums: true,
  echoLevel: 'easy',
  echoHelp: 'keys',
  dailyHelpers: true,
  practiceTime: null,
  practiceDays: [0, 1, 2, 3, 4, 5, 6],
};

interface SettingsActions {
  setTheme: (theme: ThemePreference) => void;
  setFontScale: (scale: number) => void;
  setReduceMotion: (reduce: boolean) => void;
  setNoteNaming: (naming: NoteNaming) => void;
  setOctaveNotation: (notation: OctaveNotation) => void;
  setIntervalNames: (style: IntervalNameStyle) => void;
  setDegreeNames: (naming: DegreeNaming) => void;
  setMinorSolfege: (minor: MinorSolfege) => void;
  setHarmonyNames: (system: HarmonySystem) => void;
  setA4: (hz: number) => void;
  setVolume: (bus: keyof VolumeSettings, volume: number) => void;
  setDefaultVoice: (voice: PitchedVoice) => void;
  setDailyGoal: (goal: DailyGoal) => void;
  setAutoAdvance: (on: boolean) => void;
  setDailyMinutes: (minutes: DailyMinutes) => void;
  /** Speichert (oder löscht mit null) die Tipp-Latenz einer Eingabeart. */
  setTapLatency: (input: TapInput, ms: number | null) => void;
  setVoiceRange: (range: VoiceRange | null) => void;
  setSingTolerance: (cents: SingTolerance) => void;
  setSingOctave: (on: boolean) => void;
  setSingInDaily: (on: boolean) => void;
  /** Kurs ins Tagestraining aufnehmen (true) oder herausnehmen (false). */
  setDailyCourse: (courseId: string, included: boolean) => void;
  /** Thema (Übungsart) ins Tagestraining aufnehmen oder herausnehmen. */
  setDailyTopic: (exercise: string, included: boolean) => void;
  setMidiEnabled: (on: boolean) => void;
  setMidiDevice: (id: string | null) => void;
  setMidiSound: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setReplaySolution: (on: boolean) => void;
  setListenSpeak: (on: boolean) => void;
  setListenMinutes: (minutes: ListenMinutes) => void;
  setWrongNoteLevel: (level: WrongNoteLevel) => void;
  setWrongNoteChords: (on: boolean) => void;
  setSongDegreesLevel: (level: SongDegreesLevel) => void;
  setSongDegreesChords: (on: boolean) => void;
  setSongTonicLevel: (level: SongTonicLevel) => void;
  setSongTonicChords: (on: boolean) => void;
  setSongRhythmSound: (sound: SongRhythmSound) => void;
  setSongRhythmTempo: (tempo: SongRhythmTempo) => void;
  setSongIntervalLevel: (level: SongIntervalLevel) => void;
  setSongIntervalChords: (on: boolean) => void;
  setSongWhichSound: (sound: SongWhichSound) => void;
  setSongWhichPlace: (place: SongWhichPlace) => void;
  setSongSheet: (on: boolean) => void;
  setSongSheetDegrees: (on: boolean) => void;
  setJamStyle: (style: JamStyle) => void;
  setJamKey: (key: JamKey) => void;
  setJamTempo: (tempo: JamTempo) => void;
  setJamHelp: (help: JamHelp) => void;
  setJamDrums: (drums: boolean) => void;
  setEchoLevel: (level: EchoLevel) => void;
  setEchoHelp: (help: EchoHelp) => void;
  setDailyHelpers: (on: boolean) => void;
  /** Übungszeit setzen ('HH:MM') oder entfernen (null). */
  setPracticeTime: (time: string | null) => void;
  setPracticeDays: (days: readonly number[]) => void;
  /** Übernimmt Einstellungen aus einem Backup (ungültige Werte fallen auf Standard zurück). */
  replaceAll: (raw: unknown) => void;
  resetAppearance: () => void;
  resetSound: () => void;
}

export function clampFontScale(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_SETTINGS.fontScale;
  const stepped = Math.round(scale / FONT_SCALE.step) * FONT_SCALE.step;
  return Math.min(FONT_SCALE.max, Math.max(FONT_SCALE.min, Number(stepped.toFixed(2))));
}

export function clampA4Setting(hz: number): number {
  if (!Number.isFinite(hz)) return A4_RANGE.default;
  return Math.min(A4_RANGE.max, Math.max(A4_RANGE.min, Math.round(hz)));
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.8;
  return Math.min(1, Math.max(0, Math.round(volume * 100) / 100));
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function clampTapLatency(ms: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(TAP_LATENCY_RANGE.max, Math.max(TAP_LATENCY_RANGE.min, Math.round(ms)));
}

function sanitizeTapLatency(raw: unknown): Partial<Record<TapInput, number>> {
  if (typeof raw !== 'object' || raw === null) return {};
  const input = raw as Partial<Record<string, unknown>>;
  const result: Partial<Record<TapInput, number>> = {};
  for (const key of TAP_INPUTS) {
    const value = input[key];
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = clampTapLatency(value);
  }
  return result;
}

/** Gültiger Stimmumfang: ganze MIDI-Zahlen in den Grenzen, mindestens eine Quinte. */
export function sanitizeVoiceRange(raw: unknown): VoiceRange | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { low, high } = raw as Partial<Record<'low' | 'high', unknown>>;
  if (typeof low !== 'number' || typeof high !== 'number') return null;
  if (!Number.isInteger(low) || !Number.isInteger(high)) return null;
  if (low < VOICE_LIMITS.low || high > VOICE_LIMITS.high || high - low < 7) return null;
  return { low, high };
}

/** Liste kurzer IDs ohne Doppelte; ungültig → Standard. */
function sanitizeIds(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const ids = raw.filter(
    (id): id is string => typeof id === 'string' && id.length > 0 && id.length < 100,
  );
  return [...new Set(ids)].slice(0, 200);
}

function toggleId(list: readonly string[], id: string, excluded: boolean): string[] {
  const rest = list.filter((x) => x !== id);
  return excluded ? [...rest, id] : rest;
}

function sanitizeVolumes(raw: unknown): VolumeSettings {
  const input =
    typeof raw === 'object' && raw !== null
      ? (raw as Partial<Record<keyof VolumeSettings, unknown>>)
      : {};
  const pick = (key: keyof VolumeSettings) =>
    typeof input[key] === 'number' ? clampVolume(input[key]) : DEFAULT_VOLUMES[key];
  return { music: pick('music'), metronome: pick('metronome'), feedback: pick('feedback') };
}

/** Übernimmt nur gültige Werte aus gespeicherten (evtl. älteren oder kaputten) Daten. */
export function sanitizeSettings(raw: unknown): Settings {
  const input =
    typeof raw === 'object' && raw !== null
      ? (raw as Partial<Record<keyof Settings, unknown>>)
      : {};
  return {
    theme: oneOf(input.theme, ['dark', 'light', 'system'], DEFAULT_SETTINGS.theme),
    fontScale:
      typeof input.fontScale === 'number'
        ? clampFontScale(input.fontScale)
        : DEFAULT_SETTINGS.fontScale,
    reduceMotion:
      typeof input.reduceMotion === 'boolean' ? input.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
    noteNaming: oneOf(input.noteNaming, ['de', 'intl', 'solfege'], DEFAULT_SETTINGS.noteNaming),
    octaveNotation: oneOf(
      input.octaveNotation,
      ['helmholtz', 'scientific'],
      DEFAULT_SETTINGS.octaveNotation,
    ),
    intervalNames: oneOf(input.intervalNames, ['long', 'short'], DEFAULT_SETTINGS.intervalNames),
    degreeNames: oneOf(input.degreeNames, DEGREE_NAMINGS, DEFAULT_SETTINGS.degreeNames),
    minorSolfege: oneOf(input.minorSolfege, ['do', 'la'], DEFAULT_SETTINGS.minorSolfege),
    harmonyNames: oneOf(input.harmonyNames, HARMONY_SYSTEMS, DEFAULT_SETTINGS.harmonyNames),
    a4: typeof input.a4 === 'number' ? clampA4Setting(input.a4) : DEFAULT_SETTINGS.a4,
    volumes: sanitizeVolumes(input.volumes),
    defaultVoice: oneOf(input.defaultVoice, PITCHED_VOICES, DEFAULT_SETTINGS.defaultVoice),
    dailyGoal: (DAILY_GOALS as readonly unknown[]).includes(input.dailyGoal)
      ? (input.dailyGoal as DailyGoal)
      : DEFAULT_SETTINGS.dailyGoal,
    autoAdvance:
      typeof input.autoAdvance === 'boolean' ? input.autoAdvance : DEFAULT_SETTINGS.autoAdvance,
    dailyMinutes: (DAILY_MINUTES as readonly unknown[]).includes(input.dailyMinutes)
      ? (input.dailyMinutes as DailyMinutes)
      : DEFAULT_SETTINGS.dailyMinutes,
    tapLatency: sanitizeTapLatency(input.tapLatency),
    voiceRange: sanitizeVoiceRange(input.voiceRange),
    singTolerance: (SING_TOLERANCES as readonly unknown[]).includes(input.singTolerance)
      ? (input.singTolerance as SingTolerance)
      : DEFAULT_SETTINGS.singTolerance,
    singOctave:
      typeof input.singOctave === 'boolean' ? input.singOctave : DEFAULT_SETTINGS.singOctave,
    singInDaily:
      typeof input.singInDaily === 'boolean' ? input.singInDaily : DEFAULT_SETTINGS.singInDaily,
    dailyExcludedCourses: sanitizeIds(input.dailyExcludedCourses, []),
    dailyExcludedTopics: sanitizeIds(input.dailyExcludedTopics, DEFAULT_DAILY_EXCLUDED_TOPICS),
    midiEnabled:
      typeof input.midiEnabled === 'boolean' ? input.midiEnabled : DEFAULT_SETTINGS.midiEnabled,
    midiDevice:
      typeof input.midiDevice === 'string' &&
      input.midiDevice.length > 0 &&
      input.midiDevice.length < 200
        ? input.midiDevice
        : null,
    midiSound: typeof input.midiSound === 'boolean' ? input.midiSound : DEFAULT_SETTINGS.midiSound,
    haptics: typeof input.haptics === 'boolean' ? input.haptics : DEFAULT_SETTINGS.haptics,
    replaySolution:
      typeof input.replaySolution === 'boolean'
        ? input.replaySolution
        : DEFAULT_SETTINGS.replaySolution,
    listenSpeak:
      typeof input.listenSpeak === 'boolean' ? input.listenSpeak : DEFAULT_SETTINGS.listenSpeak,
    listenMinutes: oneOf(input.listenMinutes, LISTEN_MINUTES, DEFAULT_SETTINGS.listenMinutes),
    wrongNoteLevel: oneOf(input.wrongNoteLevel, WRONG_NOTE_LEVELS, DEFAULT_SETTINGS.wrongNoteLevel),
    wrongNoteChords:
      typeof input.wrongNoteChords === 'boolean'
        ? input.wrongNoteChords
        : DEFAULT_SETTINGS.wrongNoteChords,
    songDegreesLevel: oneOf(
      input.songDegreesLevel,
      SONG_DEGREES_LEVELS,
      DEFAULT_SETTINGS.songDegreesLevel,
    ),
    songDegreesChords:
      typeof input.songDegreesChords === 'boolean'
        ? input.songDegreesChords
        : DEFAULT_SETTINGS.songDegreesChords,
    songTonicLevel: oneOf(input.songTonicLevel, SONG_TONIC_LEVELS, DEFAULT_SETTINGS.songTonicLevel),
    songTonicChords:
      typeof input.songTonicChords === 'boolean'
        ? input.songTonicChords
        : DEFAULT_SETTINGS.songTonicChords,
    songRhythmSound: oneOf(
      input.songRhythmSound,
      SONG_RHYTHM_SOUNDS,
      DEFAULT_SETTINGS.songRhythmSound,
    ),
    songRhythmTempo: oneOf(
      input.songRhythmTempo,
      SONG_RHYTHM_TEMPOS,
      DEFAULT_SETTINGS.songRhythmTempo,
    ),
    songIntervalLevel: oneOf(
      input.songIntervalLevel,
      SONG_INTERVAL_LEVELS,
      DEFAULT_SETTINGS.songIntervalLevel,
    ),
    songIntervalChords:
      typeof input.songIntervalChords === 'boolean'
        ? input.songIntervalChords
        : DEFAULT_SETTINGS.songIntervalChords,
    songWhichSound: oneOf(input.songWhichSound, SONG_WHICH_SOUNDS, DEFAULT_SETTINGS.songWhichSound),
    songWhichPlace: oneOf(input.songWhichPlace, SONG_WHICH_PLACES, DEFAULT_SETTINGS.songWhichPlace),
    songSheet: typeof input.songSheet === 'boolean' ? input.songSheet : DEFAULT_SETTINGS.songSheet,
    songSheetDegrees:
      typeof input.songSheetDegrees === 'boolean'
        ? input.songSheetDegrees
        : DEFAULT_SETTINGS.songSheetDegrees,
    jamStyle: oneOf(input.jamStyle, JAM_STYLES, DEFAULT_SETTINGS.jamStyle),
    jamKey: oneOf(input.jamKey, JAM_KEYS, DEFAULT_SETTINGS.jamKey),
    jamTempo: oneOf(input.jamTempo, JAM_TEMPOS, DEFAULT_SETTINGS.jamTempo),
    jamHelp: oneOf(input.jamHelp, JAM_HELPS, DEFAULT_SETTINGS.jamHelp),
    jamDrums: typeof input.jamDrums === 'boolean' ? input.jamDrums : DEFAULT_SETTINGS.jamDrums,
    echoLevel: oneOf(input.echoLevel, ECHO_LEVELS, DEFAULT_SETTINGS.echoLevel),
    echoHelp: oneOf(input.echoHelp, ECHO_HELPS, DEFAULT_SETTINGS.echoHelp),
    dailyHelpers:
      typeof input.dailyHelpers === 'boolean' ? input.dailyHelpers : DEFAULT_SETTINGS.dailyHelpers,
    practiceTime: sanitizePracticeTime(input.practiceTime),
    practiceDays: sanitizePracticeDays(input.practiceDays),
  };
}

/** Uhrzeit 'HH:MM' (00:00–23:59) oder null. */
export function sanitizePracticeTime(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw);
  return match ? raw : null;
}

/** Wochentage 0–6, sortiert und ohne Doppelte; leer fällt auf alle Tage zurück. */
export function sanitizePracticeDays(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [...DEFAULT_SETTINGS.practiceDays];
  const days = [
    ...new Set(raw.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6)),
  ].sort((a, b) => a - b);
  return days.length > 0 ? days : [...DEFAULT_SETTINGS.practiceDays];
}

function persisted(state: Settings): Settings {
  return {
    theme: state.theme,
    fontScale: state.fontScale,
    reduceMotion: state.reduceMotion,
    noteNaming: state.noteNaming,
    octaveNotation: state.octaveNotation,
    intervalNames: state.intervalNames,
    degreeNames: state.degreeNames,
    minorSolfege: state.minorSolfege,
    harmonyNames: state.harmonyNames,
    a4: state.a4,
    volumes: state.volumes,
    defaultVoice: state.defaultVoice,
    dailyGoal: state.dailyGoal,
    autoAdvance: state.autoAdvance,
    dailyMinutes: state.dailyMinutes,
    tapLatency: state.tapLatency,
    voiceRange: state.voiceRange,
    singTolerance: state.singTolerance,
    singOctave: state.singOctave,
    singInDaily: state.singInDaily,
    dailyExcludedCourses: state.dailyExcludedCourses,
    dailyExcludedTopics: state.dailyExcludedTopics,
    midiEnabled: state.midiEnabled,
    midiDevice: state.midiDevice,
    midiSound: state.midiSound,
    haptics: state.haptics,
    replaySolution: state.replaySolution,
    listenSpeak: state.listenSpeak,
    listenMinutes: state.listenMinutes,
    wrongNoteLevel: state.wrongNoteLevel,
    wrongNoteChords: state.wrongNoteChords,
    songDegreesLevel: state.songDegreesLevel,
    songDegreesChords: state.songDegreesChords,
    songTonicLevel: state.songTonicLevel,
    songTonicChords: state.songTonicChords,
    songRhythmSound: state.songRhythmSound,
    songRhythmTempo: state.songRhythmTempo,
    songIntervalLevel: state.songIntervalLevel,
    songIntervalChords: state.songIntervalChords,
    songWhichSound: state.songWhichSound,
    songWhichPlace: state.songWhichPlace,
    songSheet: state.songSheet,
    songSheetDegrees: state.songSheetDegrees,
    jamStyle: state.jamStyle,
    jamKey: state.jamKey,
    jamTempo: state.jamTempo,
    jamHelp: state.jamHelp,
    jamDrums: state.jamDrums,
    echoLevel: state.echoLevel,
    echoHelp: state.echoHelp,
    dailyHelpers: state.dailyHelpers,
    practiceTime: state.practiceTime,
    practiceDays: state.practiceDays,
  };
}

/** Die speicherbaren Einstellungen (ohne Aktionen), z. B. fürs Backup. */
export function currentSettings(): Settings {
  return persisted(useSettings.getState());
}

export const useSettings = create<Settings & SettingsActions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => set({ theme }),
      setFontScale: (scale) => set({ fontScale: clampFontScale(scale) }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setNoteNaming: (noteNaming) => set({ noteNaming }),
      setOctaveNotation: (octaveNotation) => set({ octaveNotation }),
      setIntervalNames: (intervalNames) => set({ intervalNames }),
      setDegreeNames: (degreeNames) => set({ degreeNames }),
      setMinorSolfege: (minorSolfege) => set({ minorSolfege }),
      setHarmonyNames: (harmonyNames) => set({ harmonyNames }),
      setA4: (hz) => set({ a4: clampA4Setting(hz) }),
      setVolume: (bus, volume) =>
        set((s) => ({ volumes: { ...s.volumes, [bus]: clampVolume(volume) } })),
      setDefaultVoice: (defaultVoice) => set({ defaultVoice }),
      setDailyGoal: (dailyGoal) => set({ dailyGoal }),
      setAutoAdvance: (autoAdvance) => set({ autoAdvance }),
      setDailyMinutes: (dailyMinutes) => set({ dailyMinutes }),
      setTapLatency: (input, ms) =>
        set((s) => {
          const next: Partial<Record<TapInput, number>> = {};
          for (const key of TAP_INPUTS) {
            const value = key === input ? ms : s.tapLatency[key];
            if (value !== null && value !== undefined) next[key] = clampTapLatency(value);
          }
          return { tapLatency: next };
        }),
      setVoiceRange: (range) => set({ voiceRange: sanitizeVoiceRange(range) }),
      setSingTolerance: (singTolerance) => set({ singTolerance }),
      setSingOctave: (singOctave) => set({ singOctave }),
      setSingInDaily: (singInDaily) => set({ singInDaily }),
      setDailyCourse: (courseId, included) =>
        set((s) => ({
          dailyExcludedCourses: toggleId(s.dailyExcludedCourses, courseId, !included),
        })),
      setDailyTopic: (exercise, included) =>
        set((s) => ({
          dailyExcludedTopics: toggleId(s.dailyExcludedTopics, exercise, !included),
        })),
      setMidiEnabled: (midiEnabled) => set({ midiEnabled }),
      setMidiDevice: (midiDevice) => set({ midiDevice }),
      setMidiSound: (midiSound) => set({ midiSound }),
      setHaptics: (haptics) => set({ haptics }),
      setReplaySolution: (replaySolution) => set({ replaySolution }),
      setListenSpeak: (listenSpeak) => set({ listenSpeak }),
      setListenMinutes: (listenMinutes) => set({ listenMinutes }),
      setWrongNoteLevel: (wrongNoteLevel) => set({ wrongNoteLevel }),
      setWrongNoteChords: (wrongNoteChords) => set({ wrongNoteChords }),
      setSongDegreesLevel: (songDegreesLevel) => set({ songDegreesLevel }),
      setSongDegreesChords: (songDegreesChords) => set({ songDegreesChords }),
      setSongTonicLevel: (songTonicLevel) => set({ songTonicLevel }),
      setSongTonicChords: (songTonicChords) => set({ songTonicChords }),
      setSongRhythmSound: (songRhythmSound) => set({ songRhythmSound }),
      setSongRhythmTempo: (songRhythmTempo) => set({ songRhythmTempo }),
      setSongIntervalLevel: (songIntervalLevel) => set({ songIntervalLevel }),
      setSongIntervalChords: (songIntervalChords) => set({ songIntervalChords }),
      setSongWhichSound: (songWhichSound) => set({ songWhichSound }),
      setSongWhichPlace: (songWhichPlace) => set({ songWhichPlace }),
      setSongSheet: (songSheet) => set({ songSheet }),
      setSongSheetDegrees: (songSheetDegrees) => set({ songSheetDegrees }),
      setJamStyle: (jamStyle) => set({ jamStyle }),
      setJamKey: (jamKey) => set({ jamKey }),
      setJamTempo: (jamTempo) => set({ jamTempo }),
      setJamHelp: (jamHelp) => set({ jamHelp }),
      setJamDrums: (jamDrums) => set({ jamDrums }),
      setEchoLevel: (echoLevel) => set({ echoLevel }),
      setEchoHelp: (echoHelp) => set({ echoHelp }),
      setDailyHelpers: (dailyHelpers) => set({ dailyHelpers }),
      setPracticeTime: (time) => set({ practiceTime: sanitizePracticeTime(time) }),
      setPracticeDays: (days) => set({ practiceDays: sanitizePracticeDays(days) }),
      replaceAll: (raw) => set(sanitizeSettings(raw)),
      resetAppearance: () =>
        set({
          theme: DEFAULT_SETTINGS.theme,
          fontScale: DEFAULT_SETTINGS.fontScale,
          reduceMotion: DEFAULT_SETTINGS.reduceMotion,
        }),
      resetSound: () =>
        set({
          a4: DEFAULT_SETTINGS.a4,
          volumes: DEFAULT_VOLUMES,
          defaultVoice: DEFAULT_SETTINGS.defaultVoice,
        }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => persisted(state),
      migrate: (stored) => sanitizeSettings(stored),
      merge: (stored, current) => ({ ...current, ...sanitizeSettings(stored) }),
    },
  ),
);
