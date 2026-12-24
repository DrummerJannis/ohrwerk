/**
 * Liederbuch (D-139): bekannte Lieder erst Abschnitt für Abschnitt heraushören, dann am Stück aus
 * dem Gedächtnis spielen, zuletzt in anderen Tonarten. Hier liegt nur die Logik ohne Oberfläche:
 * Tonarten, Abschnitte, der Trainer Ton für Ton und die Stufen des Fortschritts.
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import { accompaniment, shiftTo } from '@/exercises/by-ear/accompany';
import {
  requireSong,
  SONGS,
  type ParsedSong,
  type SongDef,
  type SongLevel,
} from '@/exercises/by-ear/songs';
import { keySignature, keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { isBlackKey } from '@/theory/pitch';

/** Heraushören (Ton für Ton mit Hilfen) oder am Stück aus dem Gedächtnis. */
export type SongbookMode = 'find' | 'play';

export const SONGBOOK_LEVELS: readonly SongLevel[] = [1, 2, 3];

/** Höchstens so viele Vorzeichen: Bis A-Dur und Es-Dur bleibt es ohne Notenbild gut spielbar. */
export const SONGBOOK_MAX_ACCIDENTALS = 3;

/** „Am Stück“ zählt als auswendig mit höchstens so vielen Fehlern und Hilfen (ein Vertipper). */
export const CLEAN_MAX = 1;

/** Am Stück: Ab so vielen falschen Tasten am selben Ton zeigt die App die Richtung … */
export const PLAY_DIRECTION_AFTER = 2;
/** … und ab so vielen die richtige Taste. */
export const PLAY_REVEAL_AFTER = 4;

export function songsOfLevel(level: SongLevel): SongDef[] {
  return SONGS.filter((s) => s.level === level);
}

/** Ein Abschnitt als Bereich der Tonliste: Töne `start` bis vor `end`. */
export interface SongSection {
  start: number;
  end: number;
}

export function songSections(def: Pick<SongDef, 'sections'>): SongSection[] {
  const out: SongSection[] = [];
  let start = 0;
  for (const size of def.sections) {
    out.push({ start, end: start + size });
    start += size;
  }
  return out;
}

/** Tonarten fürs Liederbuch: die Originaltonart zuerst, dann nach Zahl der Vorzeichen. */
export function songbookKeys(mode: Mode): KeyRef[] {
  return keysUpTo(SONGBOOK_MAX_ACCIDENTALS, mode).sort(
    (a, b) =>
      Math.abs(keySignature(a)) - Math.abs(keySignature(b)) || keySignature(b) - keySignature(a),
  );
}

export function originalKey(mode: Mode): KeyRef {
  return mode === 'major' ? { tonic: 'C', mode } : { tonic: 'A', mode };
}

/** Kurzer Schlüssel einer Tonart für Adresse und Fortschritt: „C“, „Fs“, „Bb“. */
export function keySlug(key: KeyRef): string {
  return key.tonic.replace('#', 's');
}

/** Tonart aus der Adresse; unbekannt oder ohne Angabe: die Originaltonart. */
export function keyFromSlug(slug: string | null, mode: Mode): KeyRef {
  return songbookKeys(mode).find((k) => keySlug(k) === slug) ?? originalKey(mode);
}

/** Ein Lied in einer Tonart: Töne, Grundton und die Verschiebung gegenüber dem Original. */
export interface SongInKey {
  song: ParsedSong;
  key: KeyRef;
  shift: number;
  tonic: number;
  notes: number[];
}

export function songInKey(id: string, key: KeyRef): SongInKey {
  const song = requireSong(id);
  const shift = shiftTo(song.tonic, key);
  return {
    song,
    key,
    shift,
    tonic: song.tonic + shift,
    notes: song.notes.map((n) => n.pitch + shift),
  };
}

/** Das ganze Lied als ein Bereich. */
export function wholeSong(sk: SongInKey): SongSection {
  return { start: 0, end: sk.notes.length };
}

/** Töne zwischen `from` und `to` (in Vierteln), auf den Bereich gekürzt und ab Schlag 0. */
export function clipNotes(notes: readonly MusicalNote[], from: number, to: number): MusicalNote[] {
  const out: MusicalNote[] = [];
  for (const n of notes) {
    const start = Math.max(n.beat, from);
    const end = Math.min(n.beat + n.beats, to);
    if (end - start < 1e-9) continue;
    out.push({ ...n, beat: start - from, beats: end - start });
  }
  return out;
}

/**
 * Ein Ausschnitt zum Anhören: die Melodie und auf Wunsch die Begleitung (Grundton und
 * Dreiklang je Takt), ab dem ersten Ton des Ausschnitts.
 */
export function songMusical(sk: SongInKey, range: SongSection, withChords: boolean): Musical {
  const notes = sk.song.notes.slice(range.start, range.end);
  const first = notes[0];
  const last = notes.at(-1);
  if (!first || !last) return { notes: [] };
  const from = first.beat;
  const to = last.beat + last.beats;
  const melody: MusicalNote[] = notes.map((n) => ({
    beat: n.beat - from,
    beats: n.beats,
    pitch: n.pitch + sk.shift,
    vel: 0.8,
    tag: 'melody',
  }));
  const chords = withChords
    ? clipNotes(accompaniment(sk.song, sk.key, sk.tonic).notes, from, to)
    : [];
  return { notes: [...chords, ...melody], length: to - from };
}

/** Hat das Lied eine Begleitung (Akkorde zu mehr als einer Stufe)? */
export function hasAccompaniment(sk: Pick<SongInKey, 'song'>): boolean {
  return new Set(sk.song.chords.map((c) => c.token).filter((t) => t !== null)).size >= 2;
}

/** Mindestbreite der Klaviatur in Halbtönen (gut eine Oktave, auch für kurze Lieder). */
const MIN_SPAN = 17;

/**
 * Ausschnitt der Klaviatur: alle Töne des Liedes und der Grundton mit etwas Luft, an weißen
 * Tasten begonnen und beendet. Fest für das ganze Lied, damit nichts springt.
 */
export function songKeyboardRange(sk: SongInKey): { low: number; high: number } {
  const all = [...sk.notes, sk.tonic];
  let low = Math.min(...all) - 2;
  let high = Math.max(Math.max(...all) + 2, low + MIN_SPAN);
  while (isBlackKey(low)) low -= 1;
  while (isBlackKey(high)) high += 1;
  return { low, high };
}

// ── Trainer ─────────────────────────────────────────────────────────────────

export type TrainerPhase = 'play' | 'section-done' | 'done';

export interface TrainerState {
  mode: SongbookMode;
  notes: readonly number[];
  sections: readonly SongSection[];
  /** Nächster gesuchter Ton (Index in `notes`). Der erste Ton des Liedes ist vorgegeben. */
  pos: number;
  /** Abschnitt des nächsten Tons (nach einem fertigen Abschnitt: der fertige). */
  section: number;
  /** Falsche Tasten insgesamt. */
  mistakes: number;
  /** Gezeigte Töne insgesamt (Hilfe „Nächster Ton“ oder nach vielen Fehlversuchen). */
  hints: number;
  /** Falsche Tasten am gesuchten Ton. */
  missesHere: number;
  /** Ist der gesuchte Ton schon gezeigt? */
  shown: boolean;
  phase: TrainerPhase;
}

/**
 * Startet den Trainer. Beim Heraushören kann er bei einem späteren Abschnitt beginnen
 * („Weitermachen“): Dann gilt alles davor als gespielt.
 */
export function startTrainer(
  mode: SongbookMode,
  notes: readonly number[],
  sections: readonly SongSection[],
  fromSection = 0,
): TrainerState {
  const section = Math.max(0, Math.min(fromSection, sections.length - 1));
  const start = sections[section]?.start ?? 0;
  return {
    mode,
    notes,
    sections,
    pos: Math.max(1, start),
    section,
    mistakes: 0,
    hints: 0,
    missesHere: 0,
    shown: false,
    phase: 'play',
  };
}

export type PressOutcome =
  | { kind: 'right' }
  | {
      kind: 'wrong';
      /** Wohin es geht: Der gesuchte Ton liegt höher oder tiefer. */
      direction: 'up' | 'down';
      /** Richtung anzeigen? Beim Heraushören immer, am Stück erst nach Fehlversuchen. */
      showDirection: boolean;
      /** Wurde der Ton gerade aufgedeckt (am Stück nach vielen Fehlversuchen)? */
      revealed: boolean;
    }
  /** Beim Heraushören: der zuletzt bekannte Ton, zum Orientieren noch einmal angespielt. */
  | { kind: 'anchor' }
  | { kind: 'ignored' };

/**
 * Eine Taste: richtig (weiter) oder falsch (zählt, mit Richtung). Exakte Tonhöhe zählt. Beim
 * Heraushören darf der zuletzt bekannte Ton jederzeit noch einmal klingen, ohne Fehler.
 */
export function pressKey(
  state: TrainerState,
  midi: number,
): { state: TrainerState; outcome: PressOutcome } {
  const target = state.notes[state.pos];
  if (state.phase !== 'play' || target === undefined) {
    return { state, outcome: { kind: 'ignored' } };
  }
  if (midi === target) {
    const pos = state.pos + 1;
    const end = state.sections[state.section]?.end ?? state.notes.length;
    let { section } = state;
    let phase: TrainerPhase = 'play';
    if (pos >= state.notes.length) phase = 'done';
    else if (pos >= end) {
      if (state.mode === 'find') phase = 'section-done';
      else section += 1;
    }
    return {
      state: { ...state, pos, section, phase, missesHere: 0, shown: false },
      outcome: { kind: 'right' },
    };
  }
  if (state.mode === 'find' && midi === state.notes[state.pos - 1]) {
    return { state, outcome: { kind: 'anchor' } };
  }
  const missesHere = state.missesHere + 1;
  const reveal = state.mode === 'play' && missesHere >= PLAY_REVEAL_AFTER && !state.shown;
  return {
    state: {
      ...state,
      mistakes: state.mistakes + 1,
      missesHere,
      shown: state.shown || reveal,
      hints: state.hints + (reveal ? 1 : 0),
    },
    outcome: {
      kind: 'wrong',
      direction: target > midi ? 'up' : 'down',
      showDirection: state.mode === 'find' || missesHere >= PLAY_DIRECTION_AFTER,
      revealed: reveal,
    },
  };
}

/** Hilfe: den gesuchten Ton auf der Klaviatur zeigen (zählt einmal je Ton). */
export function revealNext(state: TrainerState): TrainerState {
  if (state.phase !== 'play' || state.shown) return state;
  return { ...state, shown: true, hints: state.hints + 1 };
}

/** Nach einem fertigen Abschnitt weiter zum nächsten. */
export function nextSection(state: TrainerState): TrainerState {
  if (state.phase !== 'section-done') return state;
  return { ...state, phase: 'play', section: state.section + 1 };
}

/**
 * Was „Abschnitt anhören“ spielt: den Abschnitt, ab dem zweiten mit dem letzten bekannten Ton
 * davor, damit man den Einstieg hört.
 */
export function listenRange(state: TrainerState): SongSection {
  const section = state.sections[state.section] ?? { start: 0, end: state.notes.length };
  return { start: Math.max(0, section.start - 1), end: section.end };
}

/** Töne des Liedes und davon schon gespielte (der vorgegebene erste zählt mit). */
export function trainerProgress(state: TrainerState): { done: number; total: number } {
  return { done: state.pos, total: state.notes.length };
}

// ── Fortschritt ─────────────────────────────────────────────────────────────

/** Was vom Fortschritt eines Liedes zählt (so liegt er auch in der Datenbank). */
export interface SongProgress {
  foundAt: number | null;
  best: Readonly<Record<string, number>>;
  resume: { key: string; section: number } | null;
}

/**
 * Stufen eines Liedes: neu, angefangen, herausgehört (einmal Ton für Ton bis zum Ende),
 * auswendig (am Stück mit höchstens einem Vertipper), in mehreren Tonarten auswendig.
 */
export type SongStage = 'new' | 'started' | 'found' | 'memorized' | 'keys';

/** Tonarten, in denen ein Lied auswendig sitzt. */
export function cleanKeys(progress: SongProgress | undefined): string[] {
  if (!progress) return [];
  return Object.entries(progress.best)
    .filter(([, mistakes]) => mistakes <= CLEAN_MAX)
    .map(([key]) => key);
}

export function songStage(progress: SongProgress | undefined): SongStage {
  if (!progress) return 'new';
  const clean = cleanKeys(progress).length;
  if (clean >= 2) return 'keys';
  if (clean === 1) return 'memorized';
  if (progress.foundAt !== null) return 'found';
  if (progress.resume !== null || Object.keys(progress.best).length > 0) return 'started';
  return 'new';
}

/** Erreichte Meilensteine (0–3) für die Anzeige: herausgehört, auswendig, mehrere Tonarten. */
export function stageMilestones(stage: SongStage): number {
  switch (stage) {
    case 'keys':
      return 3;
    case 'memorized':
      return 2;
    case 'found':
      return 1;
    default:
      return 0;
  }
}

/**
 * Für „In einer anderen Tonart“: die erste Tonart der Liste, in der das Lied noch nicht
 * auswendig sitzt (sonst die Originaltonart).
 */
export function suggestedKey(mode: Mode, progress: SongProgress | undefined): KeyRef {
  const clean = new Set(cleanKeys(progress));
  if (clean.size === 0) return originalKey(mode);
  return songbookKeys(mode).find((k) => !clean.has(keySlug(k))) ?? originalKey(mode);
}
