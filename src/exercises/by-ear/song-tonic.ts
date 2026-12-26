/**
 * Grundton im Lied (D-146): Eine Stelle aus einem Lied des Liederbuchs klingt ohne Kadenz, nur die
 * Melodie (auf Wunsch mit Begleitung). Danach stehen drei oder fünf Töne zur Wahl: Welcher ist der
 * Grundton, das „Zuhause“ der Tonart? Jeden Ton kann man als Schluss der Stelle ausprobieren. So
 * beginnt jedes Nachspielen nach Gehör: erst den Grundton finden, dann den Rest in Stufen hören.
 */

import {
  appendMusical,
  musicalLength,
  progressionMusical,
  sequenceMusical,
  type Musical,
} from '@/audio/plan';
import { cadenceChords, type ContextChord } from '@/exercises/degrees/context';
import { degreeSemitones, type DegreeId } from '@/exercises/degrees/items';
import type { Rng } from '@/generators/rng';
import type { KeyRef, Mode } from '@/theory/keys';
import { tonicChord } from './melody';
import { melodyDegrees } from './song-degrees';
import { AGAIN_MAX, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import { keyRotation, snippetRange, snippetSongWeight, snippetStarts } from './song-snippet';
import type { SongTonicLevel } from './song-tonic-level';
import { hasAccompaniment, songInKey, songMusical, type SongSection } from './songbook';
import { requireSong, songById, SONGS, type SongDef } from './songs';

export { SONG_TONIC_LEVELS, type SongTonicLevel } from './song-tonic-level';

/** Stellen je Runde, wie bei „Stufen im Lied“. */
export const SONG_TONIC_ROUND = 8;
/** Der ausprobierte Schlusston bleibt so lange liegen (Schläge). */
export const TRY_HOLD = 2;
/** Beim Ausprobieren klingt mindestens so viel vom Ende der Stelle (Töne). */
const TRY_MIN_NOTES = 4;
/** Tempo der Kadenz zur Bestätigung (Schläge je Minute), wie bei „Stufen im Lied“. */
const CADENCE_TEMPO = 100;
/** Pause zwischen Kadenz und Grundton in Schlägen der Kadenz. */
const CADENCE_GAP = 0.5;

/**
 * Die Töne zur Wahl als Stufen. Neben dem Grundton stehen die Töne, die sich am ehesten wie ein
 * Zuhause anfühlen: die 5 (auf ihr enden viele Zeilen), in Dur die 4 oder die 6 (Grundton der
 * parallelen Molltonart), in Moll die ♭3 (Grundton der parallelen Durtonart). Bei fünf Tönen
 * kommen die 3 und die 4 dazu, in Moll die 4 und die ♭7.
 */
export function optionDegrees(level: SongTonicLevel, mode: Mode, rng: Rng): DegreeId[] {
  if (level === 'five')
    return mode === 'major' ? ['1', '3', '4', '5', '6'] : ['1', 'b3', '4', '5', 'b7'];
  return mode === 'major' ? ['1', '5', rng.pick<DegreeId>(['4', '6'])] : ['1', 'b3', '5'];
}

/**
 * Die Töne zur Wahl in einer Oktave um `center` (den letzten Ton der Stelle: So schließt jeder
 * ausprobierte Ton glatt an), das Fenster etwas verschoben: So ist der Grundton mal der tiefste,
 * mal der höchste, mal einer dazwischen.
 */
export function optionPitches(
  tonic: number,
  degrees: readonly DegreeId[],
  center: number,
  rng: Rng,
): number[] {
  const low = center - 6 + rng.int(-2, 2);
  return degrees.map((d) => low + ((((tonic + degreeSemitones(d) - low) % 12) + 12) % 12));
}

export interface TonicSnippet {
  songId: string;
  key: KeyRef;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /** Töne je Zeile der Anzeige: ein Abschnitt je Zeile. */
  lines: number[];
  /** Bereich der Stelle in der Tonliste des Liedes. */
  range: SongSection;
  /** Endet die Stelle auf dem Grundton? */
  endsOnTonic: boolean;
  /** Die Töne zur Wahl (MIDI, in der Tonart der Stelle), von tief nach hoch. */
  options: number[];
  /** Ihre Stufen in der Tonart. */
  degrees: DegreeId[];
  /** Welcher Ton der Grundton ist (Platz in `options`). */
  answer: number;
  /** Kadenz zur Bestätigung nach dem Prüfen (fest, damit jede Wiederholung gleich klingt). */
  cadence: ContextChord[];
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/** Eine Stelle ab Abschnitt `section` in einer Tonart, mit den Tönen zur Wahl. */
export function makeSnippet(
  songId: string,
  section: number,
  key: KeyRef,
  level: SongTonicLevel,
  rng: Rng,
): TonicSnippet {
  const sk = songInKey(songId, key);
  const { range, lines } = snippetRange(sk.song.def, section);
  const center = sk.notes[range.end - 1] ?? sk.tonic;
  const degrees = optionDegrees(level, key.mode, rng);
  const raw = optionPitches(sk.tonic, degrees, center, rng);
  const sorted = raw
    .map((pitch, i) => ({ pitch, degree: degrees[i] ?? '1' }))
    .sort((a, b) => a.pitch - b.pitch);
  return {
    songId,
    key,
    section,
    lines,
    range,
    endsOnTonic: melodyDegrees(songId)[range.end - 1] === '1',
    options: sorted.map((o) => o.pitch),
    degrees: sorted.map((o) => o.degree),
    answer: sorted.findIndex((o) => o.degree === '1'),
    cadence: cadenceChords(rng, key, sk.tonic),
  };
}

/** Kann diese Stelle wiederkommen (D-148)? Lied und Abschnitt gibt es noch. */
export function tonicLineFits(line: SongLine): boolean {
  const song = songById(line.songId);
  return song !== null && snippetStarts(song.def).includes(line.section);
}

/** Endet die Stelle ab Abschnitt `section` auf dem Grundton? */
function endsOnTonicAt(def: SongDef, section: number): boolean {
  return melodyDegrees(def.id)[snippetRange(def, section).range.end - 1] === '1';
}

/**
 * Eine Runde: jede Stelle aus einem anderen Lied, Lieder, die man übt, öfter. Die Hälfte der
 * Stellen endet auf dem Grundton, die andere nicht, gemischt: Der letzte Ton allein verrät es also
 * nicht. Die Tonarten wechseln reihum. Bis zu zwei Stellen, die beim letzten Mal danebenlagen
 * (`again`, die ältesten zuerst), kommen auf zufälligen Plätzen mit demselben Schluss wieder
 * (D-148): So bleibt die Hälfte auf dem Grundton. Ihre Tonart ist eine andere als damals, sonst
 * ließe sich der Grundton von der Lösung her merken.
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  level: SongTonicLevel,
  rng: Rng,
  size = SONG_TONIC_ROUND,
  again: readonly SongLine[] = [],
): TonicSnippet[] {
  const weight = new Map(SONGS.map((def) => [def.id, snippetSongWeight(progress.get(def.id))]));
  const drawKey = keyRotation(rng);
  const endings = rng.shuffle(Array.from({ length: size }, (_, i) => i % 2 === 0));
  const back = new Map<number, SongLine>();
  for (const line of pickAgain(again, tonicLineFits, Math.min(AGAIN_MAX, size))) {
    const onTonic = endsOnTonicAt(requireSong(line.songId).def, line.section);
    const free = endings.flatMap((e, i) => (e === onTonic && !back.has(i) ? [i] : []));
    if (free.length > 0) back.set(rng.pick(free), line);
  }
  const used = new Set<string>([...back.values()].map((line) => line.songId));
  return endings.map((onTonic, slot) => {
    const line = back.get(slot);
    if (line) {
      const { mode } = requireSong(line.songId).def;
      const key = drawKey(mode, line.key);
      return { ...makeSnippet(line.songId, line.section, key, level, rng), again: true };
    }
    const fresh = SONGS.filter((def) => !used.has(def.id));
    const pool = fresh.length > 0 ? fresh : SONGS;
    const def = rng.weighted(
      pool,
      pool.map((d) => weight.get(d.id) ?? 1),
    );
    used.add(def.id);
    const starts = snippetStarts(def);
    const fitting = starts.filter((s) => endsOnTonicAt(def, s) === onTonic);
    const section = rng.pick(fitting.length > 0 ? fitting : starts);
    return makeSnippet(def.id, section, drawKey(def.mode), level, rng);
  });
}

export function isRightAnswer(snippet: Pick<TonicSnippet, 'answer'>, choice: number): boolean {
  return choice === snippet.answer;
}

/** Die Stelle ohne Kadenz und ohne Grundakkord vorweg: nur die Melodie, auf Wunsch begleitet. */
export function questionMusical(snippet: TonicSnippet, options: { chords: boolean }): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  return songMusical(sk, snippet.range, options.chords && hasAccompaniment(sk));
}

/** Ab diesem Ton der Stelle (ab 0) klingt das Ausprobieren: die letzte Zeile, sonst mehr. */
export function tryStart(snippet: Pick<TonicSnippet, 'lines'>): number {
  const total = snippet.lines.reduce((a, b) => a + b, 0);
  let start = total;
  for (let i = snippet.lines.length - 1; i >= 0; i--) {
    start -= snippet.lines[i] ?? 0;
    if (total - start >= TRY_MIN_NOTES) break;
  }
  return Math.max(0, start);
}

/**
 * Ein Ton zur Wahl als Schluss: das Ende der Stelle, danach der Ton, lange gehalten. Der Grundton
 * klingt nach Ankommen, die anderen nach „es geht noch weiter“.
 */
export function tryMusical(
  snippet: TonicSnippet,
  choice: number,
  options: { chords: boolean },
): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const pitch = snippet.options[choice];
  if (pitch === undefined) return { notes: [] };
  const tail = songMusical(
    sk,
    { start: snippet.range.start + tryStart(snippet), end: snippet.range.end },
    options.chords && hasAccompaniment(sk),
  );
  const end = musicalLength(tail);
  return {
    notes: [...tail.notes, { beat: end, beats: TRY_HOLD, pitch, vel: 0.8, tag: 'try' }],
    length: end + TRY_HOLD,
  };
}

/** Nach dem Prüfen: die Kadenz der Tonart, dann ihr Grundton in der Lage der Auswahl. */
export function confirmMusical(snippet: TonicSnippet): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const scale = sk.song.def.tempo / CADENCE_TEMPO;
  const cadence = progressionMusical(
    snippet.cadence.map((c) => ({ pitches: c.pitches, beats: c.beats * scale })),
  );
  const tonic = snippet.options[snippet.answer] ?? sk.tonic;
  return appendMusical(
    { ...cadence, length: musicalLength(cadence) + CADENCE_GAP * scale },
    sequenceMusical([tonic], TRY_HOLD),
  );
}

/** Die ganze Stelle nach dem Prüfen; ohne Begleitung klingt vorher der Grundakkord. */
export function passageMusical(snippet: TonicSnippet, options: { chords: boolean }): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const withChords = options.chords && hasAccompaniment(sk);
  const music = songMusical(sk, snippet.range, withChords);
  return withChords ? music : appendMusical(tonicChord(sk.tonic, sk.song.def.mode), music);
}

/** Stufen aller Töne der Stelle (für die Anzeige nach dem Prüfen). */
export function snippetDegrees(snippet: Pick<TonicSnippet, 'songId' | 'range'>): DegreeId[] {
  return melodyDegrees(snippet.songId).slice(snippet.range.start, snippet.range.end);
}

/** Das Lied einer Stelle. */
export function snippetSong(snippet: Pick<TonicSnippet, 'songId'>): SongDef {
  return requireSong(snippet.songId).def;
}

export interface TonicScore {
  right: number;
  total: number;
}

/**
 * Bilanz einer Runde: Treffer bei Stellen, die auf dem Grundton enden, und bei den anderen (wer
 * nur auf den letzten Ton hört, trifft fast nur die ersten), Treffer in Moll und welche Stufen
 * statt des Grundtons gewählt wurden, die häufigste zuerst.
 */
export function tonicTally(
  snippets: readonly TonicSnippet[],
  answers: readonly number[],
): {
  home: TonicScore;
  away: TonicScore;
  minor: TonicScore;
  mistakes: { degree: DegreeId; mode: Mode; count: number }[];
} {
  const home = { right: 0, total: 0 };
  const away = { right: 0, total: 0 };
  const minor = { right: 0, total: 0 };
  const mistakes = new Map<string, { degree: DegreeId; mode: Mode; count: number }>();
  snippets.forEach((s, i) => {
    const answer = answers[i];
    if (answer === undefined) return;
    const right = isRightAnswer(s, answer);
    for (const score of [s.endsOnTonic ? home : away, ...(s.key.mode === 'minor' ? [minor] : [])]) {
      score.total += 1;
      if (right) score.right += 1;
    }
    const degree = s.degrees[answer];
    if (right || !degree) return;
    const id = `${s.key.mode}:${degree}`;
    const row = mistakes.get(id) ?? { degree, mode: s.key.mode, count: 0 };
    row.count += 1;
    mistakes.set(id, row);
  });
  return {
    home,
    away,
    minor,
    mistakes: [...mistakes.values()].sort(
      (a, b) =>
        b.count - a.count ||
        (a.mode === b.mode ? 0 : a.mode === 'major' ? -1 : 1) ||
        degreeSemitones(a.degree) - degreeSemitones(b.degree),
    ),
  };
}
