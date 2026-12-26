/**
 * Falscher Ton (D-144): kurze Stellen aus Liedern des Liederbuchs, in denen meist ein Ton falsch
 * ist. Wer das Lied im Kopf hat, hört, wo es nicht stimmt. Das geht ohne Klaviatur, also auch
 * unterwegs. „Deutlich“: ein Halbton daneben, außerhalb der Tonart. „Fein“: der Nachbarton aus
 * der Tonleiter, der in der Tonart nicht auffällt.
 */

import { appendMusical, type Musical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { keyScale, type KeyRef } from '@/theory/keys';
import { alterPitchClass, chromaOf, type PitchClass } from '@/theory/pitch';
import { chroma } from './accompany';
import { tonicChord } from './melody';
import { AGAIN_MAX, mixIn, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import { snippetRange, snippetStarts } from './song-snippet';
import {
  hasAccompaniment,
  originalKey,
  songbookKeys,
  songInKey,
  songMusical,
  songStage,
  type SongInKey,
  type SongSection,
} from './songbook';
import { requireSong, songById, SONGS, type SongDef } from './songs';
import type { WrongNoteLevel } from './wrong-note-level';

export { SNIPPET_SECTIONS, snippetRange, snippetStarts } from './song-snippet';
export { WRONG_NOTE_LEVELS, type WrongNoteLevel } from './wrong-note-level';

/** Stellen je Runde: kurz genug für zwischendurch. */
export const WRONG_NOTE_ROUND = 6;
/** So oft stimmt eine Stelle ganz, damit Raten nicht reicht; nie die erste, höchstens zwei. */
export const NO_ERROR_CHANCE = 0.2;
export const NO_ERROR_MAX = 2;
/** Die ersten Töne einer Stelle bleiben richtig: Erst danach hat das Ohr einen Halt. */
export const FIRST_CHANGEABLE = 2;
/** Kürzere Töne ändern sich nur, wenn die Stelle keine längeren hat (kaum zu hören). */
const MIN_BEATS = 0.5;

export interface WrongNoteChange {
  /** Ton der Stelle (ab 0), der falsch klingt. */
  index: number;
  /** Richtiger Ton (MIDI, in der Tonart der Stelle). */
  from: number;
  /** Was stattdessen klingt. */
  to: number;
}

export interface WrongNoteSnippet {
  songId: string;
  key: KeyRef;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /** Töne je Zeile der Anzeige: ein Abschnitt je Zeile. */
  lines: number[];
  /** Bereich der Stelle in der Tonliste des Liedes. */
  range: SongSection;
  /** null: Diesmal stimmt alles. */
  change: WrongNoteChange | null;
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/** Antwort: der Ton der Stelle (ab 0), der falsch klang, oder `none` für „alles richtig“. */
export type WrongNoteAnswer = number | 'none';

/** Tonklassen (0–11), die in der Tonart nicht fremd klingen: Dur-Tonleiter, Moll in allen drei Formen. */
export function keyChromas(key: KeyRef): Set<number> {
  const forms =
    key.mode === 'major'
      ? [keyScale(key)]
      : [keyScale(key, 'natural'), keyScale(key, 'harmonic'), keyScale(key, 'melodic')];
  return new Set(forms.flat().map(chromaOf));
}

/**
 * Mögliche falsche Töne für den Ton `index` einer Stelle; leer, wenn er richtig bleiben muss.
 * Geändert werden nur leitereigene Töne (natürliche Tonleiter). Bei „Fein“ möglichst kein Ton,
 * der schon davor oder danach kommt: Sonst klingt die Stelle nur verschoben.
 */
export function wrongNoteOptions(
  notes: readonly number[],
  index: number,
  key: KeyRef,
  level: WrongNoteLevel,
): number[] {
  const pitch = notes[index];
  if (pitch === undefined || index < FIRST_CHANGEABLE) return [];
  const scale = keyScale(key).map(chromaOf);
  const degree = scale.indexOf(chroma(pitch));
  if (degree < 0) return [];
  if (level === 'clear') {
    const inKey = keyChromas(key);
    return [pitch + 1, pitch - 1].filter((p) => !inKey.has(chroma(p)));
  }
  const up = scale[(degree + 1) % 7] ?? 0;
  const down = scale[(degree + 6) % 7] ?? 0;
  const options = [pitch + chroma(up - pitch), pitch - chroma(pitch - down)];
  const fresh = options.filter((p) => p !== notes[index - 1] && p !== notes[index + 1]);
  return fresh.length > 0 ? fresh : options;
}

/** Töne einer Stelle, die falsch klingen dürfen, mit den möglichen falschen Tönen. */
export function changeableNotes(
  sk: SongInKey,
  range: SongSection,
  level: WrongNoteLevel,
): { index: number; options: number[] }[] {
  const notes = sk.notes.slice(range.start, range.end);
  const all = notes
    .map((_, index) => ({ index, options: wrongNoteOptions(notes, index, sk.key, level) }))
    .filter((c) => c.options.length > 0);
  const long = all.filter((c) => (sk.song.notes[range.start + c.index]?.beats ?? 0) >= MIN_BEATS);
  return long.length > 0 ? long : all;
}

/** Eine Stelle: mit `withError` ein falscher Ton, sofern einer passt. */
export function makeSnippet(
  songId: string,
  key: KeyRef,
  section: number,
  level: WrongNoteLevel,
  withError: boolean,
  rng: Rng,
): WrongNoteSnippet {
  const sk = songInKey(songId, key);
  const { range, lines } = snippetRange(sk.song.def, section);
  let change: WrongNoteChange | null = null;
  if (withError) {
    const candidates = changeableNotes(sk, range, level);
    if (candidates.length > 0) {
      const pick = rng.pick(candidates);
      const from = sk.notes[range.start + pick.index] ?? 0;
      change = { index: pick.index, from, to: rng.pick(pick.options) };
    }
  }
  return { songId, key, section, lines, range, change };
}

/**
 * Wie oft ein Lied in einer Runde vorkommen kann: Lieder, an denen man schon geübt hat, öfter.
 * Neue Lieder nur aus der leichten Stufe, denn die bekannten Kinderlieder hat man im Ohr.
 */
export function songWeight(
  def: Pick<SongDef, 'level'>,
  progress: SongProgress | undefined,
): number {
  switch (songStage(progress)) {
    case 'keys':
    case 'memorized':
      return 4;
    case 'found':
      return 3;
    case 'started':
      return 2;
    case 'new':
      return def.level === 1 ? 1 : 0;
  }
}

/**
 * Kann diese Stelle wiederkommen (D-148)? Lied und Abschnitt gibt es noch, und ein Ton darin lässt
 * sich bei dieser Stufe falsch spielen, falls sie mit einem Fehler drankommt.
 */
export function wrongNoteLineFits(line: SongLine, level: WrongNoteLevel): boolean {
  const song = songById(line.songId);
  if (!song || !snippetStarts(song.def).includes(line.section)) return false;
  const sk = songInKey(line.songId, originalKey(song.def.mode));
  return changeableNotes(sk, snippetRange(song.def, line.section).range, level).length > 0;
}

/**
 * Eine Runde: verschiedene Lieder, je eine Stelle in einer zufälligen Tonart. Die erste Stelle
 * hat immer einen Fehler, danach stimmt hin und wieder eine ganz. Bis zu zwei Stellen, die beim
 * letzten Mal danebenlagen (`again`, die ältesten zuerst), kommen an zufälligen Plätzen wieder,
 * mit einem neuen falschen Ton oder ganz richtig, wie jede andere Stelle, und in einer anderen
 * Tonart als damals (D-148).
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  level: WrongNoteLevel,
  rng: Rng,
  size = WRONG_NOTE_ROUND,
  again: readonly SongLine[] = [],
): WrongNoteSnippet[] {
  const weightOf = (def: SongDef) => songWeight(def, progress.get(def.id));
  const back = pickAgain(
    again,
    (line) => wrongNoteLineFits(line, level),
    Math.min(AGAIN_MAX, size),
  );
  const pool = SONGS.filter((def) => weightOf(def) > 0);
  const songs: SongDef[] = [];
  let remaining = pool.filter((def) => !back.some((line) => line.songId === def.id));
  while (songs.length < size - back.length) {
    if (remaining.length === 0) remaining = [...pool];
    const def = rng.weighted(remaining, remaining.map(weightOf));
    songs.push(def);
    remaining = remaining.filter((d) => d !== def);
  }
  // Erst stehen die Plätze fest, dann die Fehler: Gemerkte Stellen folgen denselben Regeln wie
  // alle. Sonst verriete der Hinweis „Lag beim letzten Mal daneben“, dass ein Ton falsch ist.
  const slots = mixIn(
    songs.map((def) => ({
      def,
      section: null as number | null,
      avoid: undefined as string | undefined,
    })),
    back.map((line) => ({
      def: requireSong(line.songId).def,
      section: line.section,
      avoid: line.key,
    })),
    rng,
  );
  let quiet = 0;
  return slots.map(({ def, section, avoid }, i) => {
    const withError = i === 0 || quiet >= NO_ERROR_MAX || !rng.chance(NO_ERROR_CHANCE);
    if (!withError) quiet += 1;
    if (section !== null) {
      // Nicht in der Tonart, in der die Stelle danebenlag.
      const keys = songbookKeys(def.mode).filter((k) => k.tonic !== avoid);
      const snippet = makeSnippet(def.id, rng.pick(keys), section, level, withError, rng);
      if (!withError || snippet.change) return { ...snippet, again: true };
      // Ohne falschen Ton in dieser Tonart: In der Originaltonart passt sicher einer
      // (wrongNoteLineFits), sonst in einer der übrigen.
      const original = originalKey(def.mode);
      for (const key of [original, ...rng.shuffle(keys)]) {
        if (key.tonic === avoid) continue;
        const sure = makeSnippet(def.id, key, section, level, true, rng);
        if (sure.change) return { ...sure, again: true };
      }
      return { ...makeSnippet(def.id, original, section, level, true, rng), again: true };
    }
    const key = rng.pick(songbookKeys(def.mode));
    const starts = rng.shuffle(snippetStarts(def));
    for (const start of starts) {
      const snippet = makeSnippet(def.id, key, start, level, withError, rng);
      if (!withError || snippet.change) return snippet;
    }
    return makeSnippet(def.id, key, starts[0] ?? 0, level, false, rng);
  });
}

export function isRightAnswer(snippet: WrongNoteSnippet, answer: WrongNoteAnswer): boolean {
  return snippet.change === null ? answer === 'none' : answer === snippet.change.index;
}

/** Knapp daneben: einen Ton zu früh oder zu spät getippt. */
export function nearMiss(
  snippet: WrongNoteSnippet,
  answer: WrongNoteAnswer,
): 'early' | 'late' | null {
  if (!snippet.change || answer === 'none') return null;
  const by = answer - snippet.change.index;
  return by === -1 ? 'early' : by === 1 ? 'late' : null;
}

/**
 * Die Stelle zum Anhören: mit oder ohne den falschen Ton, auf Wunsch mit Begleitung. Mit `lead`
 * klingt vorher der Tonika-Akkord, damit die Tonart im Ohr ist.
 */
export function snippetMusical(
  snippet: WrongNoteSnippet,
  options: { altered: boolean; chords: boolean; lead: boolean },
): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const musical = songMusical(sk, snippet.range, options.chords && hasAccompaniment(sk));
  const change = options.altered ? snippet.change : null;
  if (change) {
    let melody = 0;
    musical.notes = musical.notes.map((n) => {
      if (n.tag !== 'melody') return n;
      const index = melody;
      melody += 1;
      return index === change.index ? { ...n, pitch: change.to } : n;
    });
  }
  return options.lead ? appendMusical(tonicChord(sk.tonic, sk.song.def.mode), musical) : musical;
}

/** Leitereigene Schreibweise eines Tons in der Tonart (Moll mit erhöhter sechster und siebter Stufe). */
function spellInKey(midi: number, key: KeyRef): PitchClass | null {
  const forms =
    key.mode === 'major'
      ? [keyScale(key)]
      : [keyScale(key, 'natural'), keyScale(key, 'harmonic'), keyScale(key, 'melodic')];
  return forms.flat().find((pc) => chromaOf(pc) === chroma(midi)) ?? null;
}

/** Wie die beiden Töne einer Änderung heißen, z. B. „Es statt E“, und wie weit sie auseinanderliegen. */
export function describeChange(
  change: WrongNoteChange,
  key: KeyRef,
): { from: PitchClass; to: PitchClass; direction: 'up' | 'down'; semitones: number } {
  const direction = change.to > change.from ? 'up' : 'down';
  const from = spellInKey(change.from, key) ?? 'C';
  const to = spellInKey(change.to, key) ?? alterPitchClass(from, direction === 'up' ? 1 : -1);
  return { from, to, direction, semitones: Math.abs(change.to - change.from) };
}

/** Das Lied einer Stelle (für Titel und Tonart in der Anzeige). */
export function snippetSong(snippet: Pick<WrongNoteSnippet, 'songId'>): SongDef {
  return requireSong(snippet.songId).def;
}
