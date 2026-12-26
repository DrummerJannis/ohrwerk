/**
 * Stufen im Lied (D-145): Erst klingt eine Kadenz, dann eine Stelle aus einem Lied des
 * Liederbuchs, die auf einem Ton stehen bleibt. Welche Stufe der Tonart ist dieser Ton? So hängt
 * das Gefühl für Stufen an Melodien, die man kennt, und beim Nachspielen weiß man, wo ein Lied
 * gerade steht. Das geht ohne Klaviatur, also auch unterwegs.
 */

import {
  appendMusical,
  musicalLength,
  progressionMusical,
  type Musical,
  type MusicalNote,
} from '@/audio/plan';
import {
  cadenceChords,
  degreeOfPitch,
  resolutionMusical,
  resolutionPitches,
  type ContextChord,
} from '@/exercises/degrees/context';
import {
  DIATONIC,
  degreeSemitones,
  type DegreeContext,
  type DegreeId,
} from '@/exercises/degrees/items';
import type { Rng } from '@/generators/rng';
import type { KeyRef, Mode } from '@/theory/keys';
import { accompaniment } from './accompany';
import { tonicChord } from './melody';
import type { SongDegreesLevel } from './song-degrees-level';
import { AGAIN_MAX, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import { keyRotation, snippetRange, snippetSongWeight, snippetStarts } from './song-snippet';
import { clipNotes, hasAccompaniment, songInKey, songMusical, type SongSection } from './songbook';
import { requireSong, songById, SONGS, type SongDef } from './songs';

export { SONG_DEGREES_LEVELS, type SongDegreesLevel } from './song-degrees-level';

/** Stellen je Runde: kurz genug für zwischendurch, lang genug, dass jede Stufe vorkommt. */
export const SONG_DEGREES_ROUND = 8;
/** Vor dem gefragten Ton klingen mindestens so viele Töne der Melodie: Erst dann ist es ein Lied. */
export const FIRST_TARGET = 2;
/** Der gefragte Ton bleibt mindestens so lange liegen (Schläge), damit man ihn spürt. */
export const TARGET_HOLD = 2;
/** Kürzere Töne werden nicht gefragt: Durchgangs- und Auftakttöne rauschen vorbei. */
const MIN_BEATS = 0.5;
/** Tempo der Kadenz, wie schnell das Lied auch ist (Schläge je Minute). */
const CADENCE_TEMPO = 100;
/** Pause zwischen Kadenz und Lied in Schlägen der Kadenz. */
const CADENCE_GAP = 1;

/** Plätze in der Tonleiter (0 = Grundton) je Auswahl. */
const LEVEL_STEPS: Record<SongDegreesLevel, readonly number[]> = {
  triad: [0, 2, 4],
  five: [0, 1, 2, 3, 4],
  all: [0, 1, 2, 3, 4, 5, 6],
};

/** Stufen in Dur und natürlichem Moll (wie im Kurs „Tonstufen“: 1 2 ♭3 4 5 ♭6 ♭7). */
export function contextOf(mode: Mode): DegreeContext {
  return mode === 'major' ? 'major' : 'minor';
}

/** Die Stufen zum Antworten, in der Reihenfolge der Tonleiter. */
export function levelDegrees(level: SongDegreesLevel, mode: Mode): DegreeId[] {
  const scale = DIATONIC[contextOf(mode)];
  return LEVEL_STEPS[level].map((step) => scale[step] ?? '1');
}

/** Die Stufe auf einem Platz der Tonleiter (0 = Grundton), z. B. Platz 2 in Moll: ♭3. */
export function degreeOfStep(step: number, mode: Mode): DegreeId | null {
  return DIATONIC[contextOf(mode)][step] ?? null;
}

/** Platz einer Stufe in der Tonleiter (0 bis 6) oder -1, wenn sie nicht zur Tonleiter gehört. */
export function scaleStep(degree: DegreeId, mode: Mode): number {
  return DIATONIC[contextOf(mode)].indexOf(degree);
}

/** Stufe jedes Tons eines Liedes; sie gilt in jeder Tonart, weil das Lied nur verschoben wird. */
export function melodyDegrees(songId: string): DegreeId[] {
  const song = requireSong(songId);
  return song.notes.map((n) => degreeOfPitch(song.tonic, n.pitch));
}

/** Ein möglicher gefragter Ton: Lied, Stelle und Ton der Stelle (ab 0). */
export interface DegreeTarget {
  songId: string;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  index: number;
  degree: DegreeId;
  /** Platz in der Tonleiter (0 = Grundton). */
  step: number;
}

/**
 * Alle Töne eines Liedes, nach denen bei dieser Auswahl gefragt werden kann: leitereigen (in Moll
 * die natürliche Tonleiter), nicht zu kurz und nicht ganz am Anfang der Stelle.
 */
export function songTargets(def: SongDef, level: SongDegreesLevel): DegreeTarget[] {
  const song = requireSong(def.id);
  const degrees = melodyDegrees(def.id);
  const steps = new Set(LEVEL_STEPS[level]);
  const out: DegreeTarget[] = [];
  for (const section of snippetStarts(def)) {
    const { range } = snippetRange(def, section);
    for (let index = FIRST_TARGET; index < range.end - range.start; index++) {
      const note = song.notes[range.start + index];
      const degree = degrees[range.start + index];
      if (!note || !degree || note.beats < MIN_BEATS) continue;
      const step = scaleStep(degree, def.mode);
      if (step < 0 || !steps.has(step)) continue;
      out.push({ songId: def.id, section, index, degree, step });
    }
  }
  return out;
}

export interface DegreeSnippet {
  songId: string;
  key: KeyRef;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /** Töne je Zeile der Anzeige: ein Abschnitt je Zeile. */
  lines: number[];
  /** Bereich der Stelle in der Tonliste des Liedes. */
  range: SongSection;
  /** Der gefragte Ton der Stelle (ab 0): Bis hierhin klingt die Frage. */
  target: number;
  /** Seine Stufe in der Tonart. */
  degree: DegreeId;
  /** Kadenz vor der Stelle (fest, damit jede Wiederholung gleich klingt). */
  cadence: ContextChord[];
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/** Eine Stelle zu einem gefragten Ton in einer Tonart. */
export function makeSnippet(target: DegreeTarget, key: KeyRef, rng: Rng): DegreeSnippet {
  const sk = songInKey(target.songId, key);
  const { range, lines } = snippetRange(sk.song.def, target.section);
  return {
    songId: target.songId,
    key,
    section: target.section,
    lines,
    range,
    target: target.index,
    degree: target.degree,
    cadence: cadenceChords(rng, key, sk.tonic),
  };
}

/**
 * Der gefragte Ton einer gemerkten Stelle (D-148), solange es ihn bei dieser Auswahl gibt: Lied,
 * Abschnitt und Ton passen noch, und seine Stufe gehört dazu. Sonst null.
 */
export function againTarget(line: SongLine, level: SongDegreesLevel): DegreeTarget | null {
  const song = songById(line.songId);
  if (!song || line.note === undefined) return null;
  return (
    songTargets(song.def, level).find((t) => t.section === line.section && t.index === line.note) ??
    null
  );
}

/**
 * Eine Runde: Die Stufen kommen gleich oft dran (gemischt, nie zweimal dieselbe hintereinander),
 * jede Stelle aus einem anderen Lied. Auch die Tonarten wechseln reihum, damit die Stufe und
 * nicht ein Ton im Ohr bleibt. Lieder, die man übt, kommen öfter. Fehlt eine Stufe in allen
 * Liedern, entfällt sie. Bis zu zwei Töne, die beim letzten Mal danebenlagen (`again`, die
 * ältesten zuerst), kommen wieder, wenn ihre Stufe an der Reihe ist (D-148), in einer anderen
 * Tonart als damals.
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  level: SongDegreesLevel,
  rng: Rng,
  size = SONG_DEGREES_ROUND,
  again: readonly SongLine[] = [],
): DegreeSnippet[] {
  const weight = new Map(SONGS.map((def) => [def.id, snippetSongWeight(progress.get(def.id))]));
  const targets = SONGS.filter((def) => (weight.get(def.id) ?? 0) > 0).flatMap((def) =>
    songTargets(def, level),
  );
  const steps = LEVEL_STEPS[level].filter((step) => targets.some((t) => t.step === step));
  if (steps.length === 0) return [];
  // Mit der Tonart, in der die Stelle danebenlag: Sie kommt in einer anderen wieder.
  const pending = pickAgain(
    again,
    (line) => againTarget(line, level) !== null,
    Math.min(AGAIN_MAX, size),
  ).flatMap((line) => {
    const target = againTarget(line, level);
    return target ? [{ target, avoid: line.key }] : [];
  });
  const used = new Set<string>(pending.map((p) => p.target.songId));
  const drawKey = keyRotation(rng);
  const snippets: DegreeSnippet[] = [];
  let bag: number[] = [];
  let previous: number | null = null;
  while (snippets.length < size) {
    if (bag.length === 0) {
      bag = rng.shuffle(steps);
      // Über die Grenze zweier Beutel hinweg nicht zweimal dieselbe Stufe.
      if (bag.length > 1 && bag[0] === previous) bag.push(bag.shift() ?? 0);
    }
    const step = bag.shift() ?? 0;
    const returning = pending.findIndex((p) => p.target.step === step);
    // Kommt die Stufe in dieser Runde sicher noch einmal dran (ein ganzer Beutel passt noch),
    // wartet die Stelle mit halber Chance: So steht sie mal vorn, mal weiter hinten.
    const later = size - snippets.length - 1 >= bag.length + steps.length;
    if (returning >= 0 && (!later || rng.chance(0.5))) {
      const [back] = pending.splice(returning, 1);
      if (back) {
        previous = step;
        const { mode } = requireSong(back.target.songId).def;
        snippets.push({ ...makeSnippet(back.target, drawKey(mode, back.avoid), rng), again: true });
        continue;
      }
    }
    const ofStep = targets.filter((t) => t.step === step);
    const fresh = ofStep.filter((t) => !used.has(t.songId));
    const pool = fresh.length > 0 ? fresh : ofStep;
    const songIds = [...new Set(pool.map((t) => t.songId))];
    const songId = rng.weighted(
      songIds,
      songIds.map((id) => weight.get(id) ?? 1),
    );
    const target = rng.pick(pool.filter((t) => t.songId === songId));
    const def = requireSong(songId).def;
    used.add(songId);
    previous = step;
    snippets.push(makeSnippet(target, drawKey(def.mode), rng));
  }
  return snippets;
}

export function isRightAnswer(snippet: Pick<DegreeSnippet, 'degree'>, answer: DegreeId): boolean {
  return answer === snippet.degree;
}

/** Wie weit die Antwort in der Tonleiter danebenlag (1 = Nachbarstufe), null bei fremder Stufe. */
export function stepDistance(
  snippet: Pick<DegreeSnippet, 'degree' | 'key'>,
  answer: DegreeId,
): number | null {
  const a = scaleStep(snippet.degree, snippet.key.mode);
  const b = scaleStep(answer, snippet.key.mode);
  if (a < 0 || b < 0) return null;
  const d = Math.abs(a - b);
  return Math.min(d, 7 - d);
}

/** Der gefragte Ton (MIDI, in der Tonart der Stelle). */
export function targetPitch(snippet: DegreeSnippet): number {
  const sk = songInKey(snippet.songId, snippet.key);
  return sk.notes[snippet.range.start + snippet.target] ?? sk.tonic;
}

/** Der Ton einer anderen Stufe in der Lage, die dem gefragten Ton am nächsten liegt. */
export function answerPitch(snippet: DegreeSnippet, answer: DegreeId): number {
  const sk = songInKey(snippet.songId, snippet.key);
  const pitch = targetPitch(snippet);
  const base = sk.tonic + degreeSemitones(answer);
  return base + Math.round((pitch - base) / 12) * 12;
}

/** Die Kadenz in ruhigem Tempo, umgerechnet ins Tempo des Liedes, mit kurzer Pause danach. */
function cadenceMusical(snippet: DegreeSnippet, tempo: number): Musical {
  const scale = tempo / CADENCE_TEMPO;
  const music = progressionMusical(
    snippet.cadence.map((c) => ({ pitches: c.pitches, beats: c.beats * scale })),
  );
  return { ...music, length: musicalLength(music) + CADENCE_GAP * scale };
}

/**
 * Die Frage: Kadenz, dann die Stelle bis zum gefragten Ton, der liegen bleibt. Mit `pitch` klingt
 * dort ein anderer Ton (die eigene Antwort zum Vergleich). Mit Begleitung bleibt der Akkord unter
 * dem letzten Ton mit ihm liegen. Ohne `cadence` (beim zweiten Mal im Vergleich) nur die Stelle.
 */
export function questionMusical(
  snippet: DegreeSnippet,
  options: { chords: boolean; pitch?: number; cadence?: boolean },
): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const notes = sk.song.notes.slice(snippet.range.start, snippet.range.start + snippet.target + 1);
  const first = notes[0];
  const last = notes.at(-1);
  if (!first || !last) return { notes: [] };
  const from = first.beat;
  const cut = last.beat + last.beats - from;
  const end = last.beat - from + Math.max(last.beats, TARGET_HOLD);
  const melody: MusicalNote[] = notes.map((n, i) => {
    const isTarget = i === notes.length - 1;
    return {
      beat: n.beat - from,
      beats: isTarget ? end - (n.beat - from) : n.beats,
      pitch: isTarget && options.pitch !== undefined ? options.pitch : n.pitch + sk.shift,
      vel: 0.8,
      tag: 'melody',
    };
  });
  const chords =
    options.chords && hasAccompaniment(sk)
      ? clipNotes(accompaniment(sk.song, sk.key, sk.tonic).notes, from, from + cut).map((n) =>
          n.beat + n.beats >= cut - 1e-9 ? { ...n, beats: end - n.beat } : n,
        )
      : [];
  const passage: Musical = { notes: [...chords, ...melody], length: end };
  return options.cadence === false
    ? passage
    : appendMusical(cadenceMusical(snippet, sk.song.def.tempo), passage);
}

/** Die ganze Stelle nach dem Prüfen; ohne Begleitung klingt vorher der Grundakkord. */
export function passageMusical(snippet: DegreeSnippet, options: { chords: boolean }): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  const withChords = options.chords && hasAccompaniment(sk);
  const music = songMusical(sk, snippet.range, withChords);
  return withChords ? music : appendMusical(tonicChord(sk.tonic, sk.song.def.mode), music);
}

/** Vom gefragten Ton stufenweise zum Grundton, wie im Kurs „Tonstufen“. */
export function resolutionOf(snippet: DegreeSnippet): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  return resolutionMusical(
    resolutionPitches(contextOf(snippet.key.mode), sk.tonic, targetPitch(snippet)),
  );
}

/** Stufen aller Töne der Stelle (für die Auflösung nach dem Prüfen). */
export function snippetDegrees(snippet: DegreeSnippet): DegreeId[] {
  return melodyDegrees(snippet.songId).slice(snippet.range.start, snippet.range.end);
}

/** Das Lied einer Stelle (für Titel und Tonart in der Anzeige). */
export function snippetSong(snippet: Pick<DegreeSnippet, 'songId'>): SongDef {
  return requireSong(snippet.songId).def;
}

/** Treffer je Stufe einer Runde, in der Reihenfolge der Tonleiter (Dur und Moll getrennt). */
export function degreeTally(
  snippets: readonly DegreeSnippet[],
  answers: readonly DegreeId[],
): { degree: DegreeId; mode: Mode; right: number; total: number }[] {
  const rows = new Map<string, { degree: DegreeId; mode: Mode; right: number; total: number }>();
  snippets.forEach((s, i) => {
    const answer = answers[i];
    if (answer === undefined) return;
    const id = `${s.key.mode}:${s.degree}`;
    const row = rows.get(id) ?? { degree: s.degree, mode: s.key.mode, right: 0, total: 0 };
    row.total += 1;
    if (isRightAnswer(s, answer)) row.right += 1;
    rows.set(id, row);
  });
  return [...rows.values()].sort(
    (a, b) =>
      (a.mode === b.mode ? 0 : a.mode === 'major' ? -1 : 1) ||
      scaleStep(a.degree, a.mode) - scaleStep(b.degree, b.mode),
  );
}
