/**
 * Singen im Lied (D-152): ein Lied aus dem Liederbuch Zeile für Zeile singen, bevor man es am
 * Klavier sucht. „Nachsingen“ spielt die Zeile vor, „aus dem Kopf“ nur ihren ersten Ton. Hier
 * liegt nur die Logik ohne Oberfläche: Lage für die Stimme, Vorgabe, Aufgabe, Durchgang und
 * Ergebnis.
 */

import { appendMusical, type Musical, type MusicalNote } from '@/audio/plan';
import type { KeyRef } from '@/theory/keys';
import { freeTask, matchSing, octaveShiftInto, overflowOf } from '../sing/shared';
import type { SingAnswer, SingTask, VoiceSpan } from '../types';
import { tonicChord } from './melody';
import type { SongSingMode } from './song-progress';
import { keySlug, songbookKeys, songInKey, type SongInKey, type SongSection } from './songbook';
import type { SongDef } from './songs';

export { SONG_SING_MODES, type SongSingMode } from './song-progress';

/** So viele Halbtöne darf ein Lied über den Stimmumfang ragen, ohne dass Ohrwerk umschlägt. */
export const SING_OVERFLOW_OK = 1;

/** Lage zum Singen: das Lied in seiner Tonart, um ganze Oktaven in den Stimmumfang gelegt. */
export interface SingLayout {
  /** Verschiebung in Halbtönen gegenüber der Lage am Klavier (Vielfaches von 12). */
  octave: number;
  /** Halbtöne, die das Lied danach noch über den Umfang hinausragt (0 = passt ganz). */
  overflow: number;
}

/** Ganze Oktaven, damit alle Zeilen in derselben Lage bequem liegen (eine Lage fürs ganze Lied). */
export function singLayout(sk: Pick<SongInKey, 'notes'>, span: VoiceSpan): SingLayout {
  const octave = octaveShiftInto(sk.notes, span);
  return {
    octave,
    overflow: overflowOf(
      sk.notes.map((n) => n + octave),
      span,
    ),
  };
}

/**
 * Passt das Lied in dieser Tonart nicht zur Stimme, die erste Tonart des Liederbuchs, in der es
 * am besten passt (Originaltonart zuerst, dann wenige Vorzeichen); sonst null.
 */
export function betterSingKey(
  def: Pick<SongDef, 'id' | 'mode'>,
  key: KeyRef,
  span: VoiceSpan,
): KeyRef | null {
  const here = singLayout(songInKey(def.id, key), span).overflow;
  if (here <= SING_OVERFLOW_OK) return null;
  let best: { key: KeyRef; overflow: number } | null = null;
  for (const candidate of songbookKeys(def.mode)) {
    if (keySlug(candidate) === keySlug(key)) continue;
    const overflow = singLayout(songInKey(def.id, candidate), span).overflow;
    if (!best || overflow < best.overflow) best = { key: candidate, overflow };
  }
  return best && best.overflow < here ? best.key : null;
}

/** Zieltöne einer Zeile in der Lage zum Singen. */
export function lineTargets(
  sk: Pick<SongInKey, 'notes'>,
  layout: SingLayout,
  line: SongSection,
): number[] {
  return sk.notes.slice(line.start, line.end).map((n) => n + layout.octave);
}

/**
 * Frei singen, ohne Metronom: Es zählt die Tonhöhe der Reihe nach, nicht der Rhythmus. Gleiche
 * Töne hintereinander dürfen in einem Atemzug klingen.
 */
export function lineTask(targets: readonly number[]): SingTask {
  return { ...freeTask(targets), joinRepeats: true };
}

/**
 * Getroffene Töne einer gesungenen Zeile. Gleiche Töne hintereinander zählen als einer, so wie
 * die Rückmeldung sie zeigt („4 von 5 Tönen“).
 */
export function lineTally(task: SingTask, answer: SingAnswer): { right: number; total: number } {
  const { notes } = matchSing(task, answer);
  const shown = notes.filter(
    (note, i) => !task.joinRepeats || notes[i - 1]?.target !== note.target,
  );
  return { right: shown.filter((n) => n.pitchOk).length, total: shown.length };
}

/** Grundton für den Akkord vor der ersten Zeile, in mittlerer Lage wie bei den Kadenzen. */
function chordTonic(tonic: number): number {
  let t = tonic;
  while (t > 64) t -= 12;
  while (t < 48) t += 12;
  return t;
}

/** Die Zeile in der Lage zum Singen, im Rhythmus des Liedes und ab Schlag 0. */
export function lineMusical(sk: SongInKey, layout: SingLayout, line: SongSection): Musical {
  const notes = sk.song.notes.slice(line.start, line.end);
  const first = notes[0];
  const last = notes.at(-1);
  if (!first || !last) return { notes: [] };
  const melody: MusicalNote[] = notes.map((n) => ({
    beat: n.beat - first.beat,
    beats: n.beats,
    pitch: n.pitch + sk.shift + layout.octave,
    vel: 0.8,
    tag: 'melody',
  }));
  return { notes: melody, length: last.beat + last.beats - first.beat };
}

/** So lange klingt der erste Ton aus dem Kopf (Schläge). */
const START_TONE_BEATS = 2;

/**
 * Vorgabe vor dem Singen: Nachsingen spielt die ganze Zeile, aus dem Kopf nur ihren ersten Ton.
 * Mit `withKey` klingt vorher der Grundakkord, damit die Tonart steht (vor der ersten Zeile).
 */
export function linePrompt(
  sk: SongInKey,
  layout: SingLayout,
  line: SongSection,
  mode: SongSingMode,
  withKey: boolean,
): Musical {
  const full = lineMusical(sk, layout, line);
  const first = full.notes[0];
  const music: Musical =
    mode === 'echo' || !first
      ? full
      : { notes: [{ ...first, beat: 0, beats: START_TONE_BEATS }], length: START_TONE_BEATS };
  if (!withKey || music.notes.length === 0) return music;
  return appendMusical(tonicChord(chordTonic(sk.tonic + layout.octave), sk.key.mode), music);
}

// ── Durchgang ───────────────────────────────────────────────────────────────

export interface SongSingState {
  mode: SongSingMode;
  /** Aktuelle Zeile ab 0; gleich der Zahl der Zeilen, wenn alle gesungen sind. */
  line: number;
  /** Versuche an der aktuellen Zeile. */
  tries: number;
  /** Je Zeile: beim ersten Versuch getroffen; null = noch nicht gesungen. */
  first: (boolean | null)[];
  /** Je Zeile: irgendwann getroffen. */
  hit: boolean[];
  /** Je Zeile: aus dem Kopf vor dem ersten Versuch vorgespielt. */
  shown: boolean[];
}

export function startSongSing(lines: number, mode: SongSingMode): SongSingState {
  return {
    mode,
    line: 0,
    tries: 0,
    first: Array.from({ length: lines }, () => null),
    hit: Array.from({ length: lines }, () => false),
    shown: Array.from({ length: lines }, () => false),
  };
}

export function singDone(state: SongSingState): boolean {
  return state.line >= state.first.length;
}

/** Ein Versuch an der aktuellen Zeile ist ausgewertet. */
export function singLine(state: SongSingState, correct: boolean): SongSingState {
  if (singDone(state)) return state;
  const first = [...state.first];
  const hit = [...state.hit];
  if (first[state.line] === null) first[state.line] = correct;
  if (correct) hit[state.line] = true;
  return { ...state, tries: state.tries + 1, first, hit };
}

/**
 * Aus dem Kopf: Die Zeile wird vor dem ersten Versuch vorgespielt. Sie zählt dann nicht als auf
 * Anhieb gesungen; weiter geht es trotzdem erst nach einem Versuch.
 */
export function revealSingLine(state: SongSingState): SongSingState {
  if (singDone(state) || state.first[state.line] !== null) return state;
  const first = [...state.first];
  const shown = [...state.shown];
  first[state.line] = false;
  shown[state.line] = true;
  return { ...state, first, shown };
}

/** Ist der erste Versuch der aktuellen Zeile schon entschieden (gesungen oder vorgespielt)? */
export function lineDecided(state: SongSingState): boolean {
  return singDone(state) || state.first[state.line] !== null;
}

/** Weiter zur nächsten Zeile (erst nach mindestens einem Versuch). */
export function nextSingLine(state: SongSingState): SongSingState {
  if (singDone(state) || state.tries === 0) return state;
  return { ...state, line: state.line + 1, tries: 0 };
}

export interface SongSingResult {
  lines: number;
  /** Zeilen, die beim ersten Versuch saßen. */
  firstTry: number;
  /** Zeilen, die beim ersten Versuch nicht saßen (das gespeicherte Ergebnis, 0 = alle). */
  missed: number;
}

export function singResult(state: SongSingState): SongSingResult {
  const lines = state.first.length;
  const firstTry = state.first.filter((f) => f === true).length;
  return { lines, firstTry, missed: lines - firstTry };
}

/** Fortschritt für Balken und Kopf: gesungene Zeilen von allen. */
export function singProgress(state: SongSingState): { done: number; total: number } {
  const total = state.first.length;
  const done = Math.min(total, state.line + (state.tries > 0 ? 1 : 0));
  return { done, total };
}
