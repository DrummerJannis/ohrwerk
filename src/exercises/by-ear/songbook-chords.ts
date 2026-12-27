/**
 * Liederbuch, Begleiten (D-140): zu einem Lied die Akkorde heraushören, Zeile für Zeile, und
 * danach aus dem Kopf setzen. Hier liegt nur die Logik ohne Oberfläche: Akkordwechsel, Zeilen,
 * die Auswahl der Akkorde, der Trainer und die Stufen des Fortschritts.
 */

import type { Musical } from '@/audio/plan';
import type { KeyRef, Mode } from '@/theory/keys';
import { isBlackKey } from '@/theory/pitch';
import { chordMatches, chordShape, songAccompaniment } from './accompany';
import { chordGrip } from './chords';
import {
  CLEAN_MAX,
  clipNotes,
  keySlug,
  songbookKeys,
  songSections,
  type SongbookMode,
  type SongInKey,
} from './songbook';
import { chordChanges, type ParsedSong } from './songs';

/** Am Stück: Nach so vielen falschen Akkorden an einer Stelle zeigt die App den richtigen. */
export const CHORD_REVEAL_AFTER = 2;

/** Ein Akkordwechsel: Stufe (`I`, `V7` …) und Lage im Lied in Vierteln. */
export interface ChordSlot {
  token: string;
  beat: number;
  beats: number;
}

/** Eine Zeile zum Heraushören: Zeitfenster in Vierteln und die Akkordwechsel darin. */
export interface ChordRow {
  from: number;
  to: number;
  /** Akkordwechsel `start` bis vor `end` (Index in der Liste der Wechsel). */
  start: number;
  end: number;
}

const EPS = 1e-9;

/** So viele Akkordwechsel hat eine Zeile mindestens (außer bei ganz kurzen Liedern). */
const MIN_ROW_SLOTS = 2;

/** Dominante mit und ohne Septime gilt beim Tippen als derselbe Akkord. */
function normalize(token: string): string {
  return token === 'V7' ? 'V' : token;
}

export function sameChord(a: string, b: string): boolean {
  return normalize(a) === normalize(b);
}

/**
 * Die Akkordwechsel zum Tippen: ohne Auftakt ohne Akkord, gleiche Akkorde hintereinander
 * zusammen (auch V und V⁷, angezeigt wird dann V⁷).
 */
export function chordSlots(song: Pick<ParsedSong, 'chords'>): ChordSlot[] {
  const out: ChordSlot[] = [];
  for (const change of chordChanges(song)) {
    const { token } = change;
    if (token === null) continue;
    const last = out.at(-1);
    if (
      last &&
      sameChord(last.token, token) &&
      Math.abs(last.beat + last.beats - change.beat) < EPS
    ) {
      last.beats += change.beats;
      if (token === 'V7') last.token = 'V7';
    } else {
      out.push({ token, beat: change.beat, beats: change.beats });
    }
  }
  return out;
}

/**
 * Zeilen nach den Abschnitten der Melodie. Ein Akkordwechsel gehört zur Zeile, in der er
 * beginnt; Abschnitte ohne eigenen Wechsel hängen an der Zeile davor, und eine Zeile hat
 * mindestens zwei Wechsel.
 */
export function chordRows(song: ParsedSong, slots: readonly ChordSlot[]): ChordRow[] {
  const starts = songSections(song.def).map((s) => song.notes[s.start]?.beat ?? 0);
  const rows: ChordRow[] = [];
  let j = 0;
  starts.forEach((from, i) => {
    const to = starts[i + 1] ?? song.length;
    const start = j;
    const last = i === starts.length - 1;
    while (j < slots.length && (last || (slots[j]?.beat ?? 0) < to - EPS)) j += 1;
    const begin = i === 0 ? Math.min(from, slots[0]?.beat ?? from) : from;
    rows.push({ from: begin, to, start, end: j });
  });
  // Zeilen ohne eigenen Wechsel an die vorige hängen (eine leere erste an die nächste).
  const merged: ChordRow[] = [];
  for (const row of rows) {
    const previous = merged.at(-1);
    if (previous && row.end === row.start) {
      previous.to = row.to;
    } else if (previous && previous.end === previous.start) {
      merged[merged.length - 1] = { ...row, from: previous.from };
    } else {
      merged.push({ ...row });
    }
  }
  // Jede Zeile mit mindestens zwei Wechseln, sonst wäre nach jedem Akkord eine Pause.
  const grouped: ChordRow[] = [];
  for (const row of merged.filter((r) => r.end > r.start)) {
    const open = grouped.at(-1);
    if (open && open.end - open.start < MIN_ROW_SLOTS) {
      open.to = row.to;
      open.end = row.end;
    } else {
      grouped.push({ ...row });
    }
  }
  const tail = grouped.at(-1);
  const before = grouped.at(-2);
  if (tail && before && tail.end - tail.start < MIN_ROW_SLOTS) {
    before.to = tail.to;
    before.end = tail.end;
    grouped.pop();
  }
  return grouped;
}

/** Melodie (und auf Wunsch die Begleitung) in einem Zeitfenster, ab Schlag 0. */
export function windowMusical(
  sk: SongInKey,
  from: number,
  to: number,
  withChords: boolean,
): Musical {
  const melody = clipNotes(
    sk.song.notes.map((n) => ({
      beat: n.beat,
      beats: n.beats,
      pitch: n.pitch + sk.shift,
      vel: 0.8,
      tag: 'melody',
    })),
    from,
    to,
  );
  const chords = withChords
    ? clipNotes(songAccompaniment(sk.song, sk.song.def.meter, sk.key, sk.tonic).notes, from, to)
    : [];
  return { notes: [...chords, ...melody], length: to - from };
}

/** Ein Griff zum Akkord in der Lage um den Grundton (Grundstellung, wie im Kurs). */
export function chordGripIn(key: KeyRef, token: string, tonic: number): number[] {
  return chordGrip(chordShape(key, token), tonic);
}

/** Der Akkord zum Antippen: kurz angeschlagen, in der Lage des Griffs. */
export function chordMusical(key: KeyRef, token: string, tonic: number): Musical {
  const notes = chordGripIn(key, token, tonic).map((pitch) => ({
    beat: 0,
    beats: 1.5,
    pitch,
    vel: 0.6,
    tag: 'chord',
  }));
  return { notes, length: 1.5 };
}

/**
 * Welcher Akkord der Auswahl ist gegriffen? Mindestens drei verschiedene Töne, Lage und
 * Umkehrung egal; zur Dominante zählt auch der Griff mit Septime. Sonst null.
 */
export function chordFromNotes(
  key: KeyRef,
  palette: readonly PaletteChord[],
  notes: readonly number[],
): string | null {
  if (new Set(notes.map((n) => ((n % 12) + 12) % 12)).size < 3) return null;
  for (const { token } of palette) {
    const shapes = [chordShape(key, token)];
    if (token === 'V') shapes.push(chordShape(key, 'V7'));
    if (shapes.some((shape) => chordMatches(shape, notes))) return token;
  }
  return null;
}

/** Antwort für einen gegriffenen Akkord, der nicht in der Auswahl steht (immer falsch). */
export const OTHER_CHORD = '?';

/**
 * Dreiklänge (Dur, Moll, vermindert, übermäßig, sus) und Septakkorde, auch ohne Quinte, als
 * Abstände vom Grundton.
 */
const CHORD_SHAPES: readonly (readonly number[])[] = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
  [0, 4, 8],
  [0, 2, 7],
  [0, 5, 7],
  [0, 4, 7, 10],
  [0, 4, 7, 11],
  [0, 3, 7, 10],
  [0, 3, 7, 11],
  [0, 3, 6, 10],
  [0, 3, 6, 9],
  [0, 4, 10],
  [0, 4, 11],
  [0, 3, 10],
];

/**
 * Klingen die Töne wie ein Akkord, in beliebiger Umkehrung? Dann ist ein Griff außerhalb der
 * Auswahl eine (falsche) Antwort; lose Töne und Cluster zählen nicht.
 */
export function soundsLikeChord(notes: readonly number[]): boolean {
  const classes = [...new Set(notes.map((n) => ((n % 12) + 12) % 12))];
  if (classes.length < 3 || classes.length > 4) return false;
  return classes.some((root) => {
    const steps = new Set(classes.map((c) => (c - root + 12) % 12));
    return CHORD_SHAPES.some((s) => s.length === steps.size && s.every((i) => steps.has(i)));
  });
}

/** Klaviatur für die Griffe: alle möglichen Griffe der Tonart mit etwas Luft. */
export function chordKeyboardRange(tonic: number): { low: number; high: number } {
  let low = tonic - 7;
  let high = tonic + 14;
  while (isBlackKey(low)) low -= 1;
  while (isBlackKey(high)) high += 1;
  return { low, high };
}

/** Reihenfolge der Akkorde in der Auswahl: nach Stufen der Tonleiter. */
const ORDER: Record<Mode, readonly string[]> = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'V', 'VI', 'VII'],
};

/** Ein Akkord der Auswahl: Stufe zum Vergleichen und die Stufe, nach der er heißt. */
export interface PaletteChord {
  token: string;
  /** Angezeigt wird V⁷, wenn das Lied die Dominante nur mit Septime hat. */
  display: string;
}

/**
 * Akkorde zur Auswahl: immer die drei Hauptakkorde (in Moll i, iv, V), dazu die übrigen des
 * Liedes, nach Stufen geordnet.
 */
export function chordPalette(mode: Mode, slots: readonly ChordSlot[]): PaletteChord[] {
  const base = mode === 'major' ? ['I', 'IV', 'V'] : ['i', 'iv', 'V'];
  const used = slots.map((s) => normalize(s.token));
  const tokens = [...new Set([...base, ...used])];
  const order = ORDER[mode];
  const rank = (token: string) => {
    const i = order.indexOf(token);
    return i < 0 ? order.length : i;
  };
  tokens.sort((a, b) => rank(a) - rank(b));
  const onlySeventh = slots.some((s) => s.token === 'V7') && !slots.some((s) => s.token === 'V');
  return tokens.map((token) => ({
    token,
    display: token === 'V' && onlySeventh ? 'V7' : token,
  }));
}

// ── Trainer ─────────────────────────────────────────────────────────────────

export type ChordPhase = 'play' | 'row-done' | 'done';

export interface ChordTrainerState {
  mode: SongbookMode;
  slots: readonly ChordSlot[];
  rows: readonly ChordRow[];
  /** Nächster gesuchter Akkordwechsel. */
  pos: number;
  /** Zeile des nächsten Wechsels (nach einer fertigen Zeile: die fertige). */
  row: number;
  mistakes: number;
  /** Gezeigte Akkorde (Hilfe oder nach Fehlversuchen). */
  hints: number;
  missesHere: number;
  shown: boolean;
  phase: ChordPhase;
}

export function startChordTrainer(
  mode: SongbookMode,
  slots: readonly ChordSlot[],
  rows: readonly ChordRow[],
): ChordTrainerState {
  return {
    mode,
    slots,
    rows,
    pos: 0,
    row: 0,
    mistakes: 0,
    hints: 0,
    missesHere: 0,
    shown: false,
    phase: slots.length > 0 ? 'play' : 'done',
  };
}

export type ChordOutcome =
  | { kind: 'right' }
  | {
      kind: 'wrong';
      /** Am Stück nach Fehlversuchen: Der richtige Akkord ist jetzt markiert. */
      revealed: boolean;
    }
  | { kind: 'ignored' };

/** Ein getippter Akkord: richtig (weiter) oder falsch (zählt). */
export function pickChord(
  state: ChordTrainerState,
  token: string,
): { state: ChordTrainerState; outcome: ChordOutcome } {
  const target = state.slots[state.pos];
  if (state.phase !== 'play' || !target) return { state, outcome: { kind: 'ignored' } };
  if (sameChord(token, target.token)) {
    const pos = state.pos + 1;
    const end = state.rows[state.row]?.end ?? state.slots.length;
    let { row } = state;
    let phase: ChordPhase = 'play';
    if (pos >= state.slots.length) phase = 'done';
    else if (pos >= end) {
      if (state.mode === 'find') phase = 'row-done';
      else row += 1;
    }
    return {
      state: { ...state, pos, row, phase, missesHere: 0, shown: false },
      outcome: { kind: 'right' },
    };
  }
  const missesHere = state.missesHere + 1;
  const reveal = state.mode === 'play' && missesHere >= CHORD_REVEAL_AFTER && !state.shown;
  return {
    state: {
      ...state,
      mistakes: state.mistakes + 1,
      missesHere,
      shown: state.shown || reveal,
      hints: state.hints + (reveal ? 1 : 0),
    },
    outcome: { kind: 'wrong', revealed: reveal },
  };
}

/** Hilfe: den gesuchten Akkord in der Auswahl zeigen (zählt einmal je Wechsel). */
export function revealChord(state: ChordTrainerState): ChordTrainerState {
  if (state.phase !== 'play' || state.shown) return state;
  return { ...state, shown: true, hints: state.hints + 1 };
}

/** Nach einer fertigen Zeile weiter zur nächsten. */
export function nextChordRow(state: ChordTrainerState): ChordTrainerState {
  if (state.phase !== 'row-done') return state;
  return { ...state, phase: 'play', row: state.row + 1 };
}

export function chordTrainerProgress(state: ChordTrainerState): { done: number; total: number } {
  return { done: state.pos, total: state.slots.length };
}

// ── Fortschritt ─────────────────────────────────────────────────────────────

/** Was von der Begleitung zählt (so liegt es auch in der Datenbank, beides darf fehlen). */
export interface ChordProgress {
  chordsFoundAt?: number | null;
  chordsBest?: Readonly<Record<string, number>>;
  /** Im Takt begleiten (D-141): wenigste Wackler je Tonart. */
  chordsTimedBest?: Readonly<Record<string, number>>;
}

/** Begleitung: neu, herausgehört, aus dem Kopf (höchstens ein Fehler oder eine Hilfe). */
export type ChordStage = 'new' | 'found' | 'memorized';

/** Tonarten, in denen die Begleitung sitzt. */
export function chordCleanKeys(progress: ChordProgress | undefined): string[] {
  return Object.entries(progress?.chordsBest ?? {})
    .filter(([, mistakes]) => mistakes <= CLEAN_MAX)
    .map(([key]) => key);
}

export function chordStage(progress: ChordProgress | undefined): ChordStage {
  if (chordCleanKeys(progress).length > 0) return 'memorized';
  if (progress?.chordsFoundAt != null || Object.keys(progress?.chordsBest ?? {}).length > 0) {
    return 'found';
  }
  return 'new';
}

/** Nächste Tonart für die Begleitung: die erste, in der sie noch nicht sitzt. */
export function suggestedChordKey(mode: Mode, progress: ChordProgress | undefined): KeyRef {
  const clean = new Set(chordCleanKeys(progress));
  const keys = songbookKeys(mode);
  return keys.find((k) => !clean.has(keySlug(k))) ?? keys[0] ?? { tonic: 'C', mode };
}
