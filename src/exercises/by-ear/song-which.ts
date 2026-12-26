/**
 * Welches Lied? (D-153): Eine Stelle aus einem Lied des Liederbuchs klingt, und man wählt aus vier
 * Liedern, welches es ist. Nach Gehör spielen kann man nur, was man im Kopf hat; ein Lied an ein
 * paar Tönen zu erkennen, auch in einer anderen Tonart, ist der erste Schritt dazu. Die Stelle
 * klingt als Melodie, nur mit ihren Tönen (alle gleich lang) oder nur mit ihrem Rhythmus (alle auf
 * einem Ton). So hört man, was ein Lied ausmacht: An den Tönen erkennt man es viel eher als am
 * Rhythmus. Ohne Klaviatur, also auch unterwegs.
 */

import { appendMusical, musicalLength, type Musical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import { AGAIN_MAX, mixIn, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import { keyRotation, snippetRange, snippetSongWeight, snippetStarts } from './song-snippet';
import type { SongWhichPlace, SongWhichSound } from './song-which-options';
import {
  hasAccompaniment,
  songInKey,
  songMusical,
  type SongInKey,
  type SongSection,
} from './songbook';
import { requireSong, songById, SONGS, type SongDef } from './songs';

export {
  SONG_WHICH_PLACES,
  SONG_WHICH_SOUNDS,
  type SongWhichPlace,
  type SongWhichSound,
} from './song-which-options';

/** Stellen je Runde, jede aus einem anderen Lied. */
export const SONG_WHICH_ROUND = 8;
/** Lieder zur Wahl je Stelle, das richtige eingeschlossen. */
export const WHICH_CHOICES = 4;
/** Nur Töne: Jeder Ton klingt einen Schlag lang, gleichmäßig in diesem Tempo (Schläge je Minute). */
export const PITCHES_TEMPO = 132;
/** Nur Rhythmus: Töne auf der Eins eines Taktes klingen etwas lauter, damit der Takt hörbar bleibt. */
const DOWNBEAT_VEL = 0.92;
const OFFBEAT_VEL = 0.7;

export interface WhichSnippet {
  songId: string;
  key: KeyRef;
  /** Erster Abschnitt der Stelle (ab 0); 0 ist der Anfang des Liedes. */
  section: number;
  /** Töne je Zeile der Anzeige: ein Abschnitt je Zeile. */
  lines: number[];
  /** Bereich der Stelle in der Tonliste des Liedes. */
  range: SongSection;
  /** Die Lieder zur Wahl in der Reihenfolge der Knöpfe; das richtige ist dabei. */
  choices: string[];
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/**
 * Erste Abschnitte, mit denen eine Stelle an diesem Ort beginnen kann: am Anfang der erste,
 * mittendrin jeder spätere, nach dem noch ein Abschnitt folgt.
 */
export function placeStarts(def: Pick<SongDef, 'sections'>, place: SongWhichPlace): number[] {
  const starts = snippetStarts(def);
  return place === 'start' ? starts.slice(0, 1) : starts.slice(1);
}

/**
 * Wie die anderen Lieder zur Wahl dem richtigen gleichen sollen, je nachdem, was man hört: Was
 * hörbar ist, soll die Antwort nicht schon verraten. Die Melodie verrät Takt und Tongeschlecht,
 * nur die Töne das Tongeschlecht, nur der Rhythmus den Takt. Die erste Gruppe geht vor.
 */
function choiceTiers(target: SongDef, sound: SongWhichSound): ((def: SongDef) => boolean)[] {
  const meter = (def: SongDef) => def.meter === target.meter;
  const mode = (def: SongDef) => def.mode === target.mode;
  switch (sound) {
    case 'melody':
      return [(d) => meter(d) && mode(d), (d) => mode(d) && !meter(d), (d) => meter(d) && !mode(d)];
    case 'pitches':
      return [mode];
    case 'rhythm':
      return [meter];
  }
}

/**
 * Die Lieder zur Wahl: das richtige und drei andere, gemischt. Die anderen gleichen ihm, wo man es
 * hört (Takt, Tongeschlecht); Lieder, die man übt, kommen öfter dran, weil man sie kennt.
 */
export function pickChoices(
  target: SongDef,
  sound: SongWhichSound,
  weight: (songId: string) => number,
  rng: Rng,
  count = WHICH_CHOICES,
): string[] {
  let rest = SONGS.filter((def) => def.id !== target.id);
  const picked: string[] = [];
  for (const fits of [...choiceTiers(target, sound), () => true]) {
    let pool = rest.filter(fits);
    while (picked.length < count - 1 && pool.length > 0) {
      const def = rng.weighted(
        pool,
        pool.map((d) => weight(d.id)),
      );
      picked.push(def.id);
      pool = pool.filter((d) => d.id !== def.id);
      rest = rest.filter((d) => d.id !== def.id);
    }
  }
  return rng.shuffle([target.id, ...picked]);
}

/** Eine Stelle ab Abschnitt `section` in einer Tonart, mit den Liedern zur Wahl. */
export function makeSnippet(
  songId: string,
  section: number,
  key: KeyRef,
  choices: readonly string[],
): WhichSnippet {
  const { range, lines } = snippetRange(requireSong(songId).def, section);
  return { songId, key, section, lines, range, choices: [...choices] };
}

/** Eine gemerkte Stelle (D-148) passt, solange es Lied und Abschnitt gibt und der Ort stimmt. */
export function againFits(line: SongLine, place: SongWhichPlace): boolean {
  const song = songById(line.songId);
  return song !== null && placeStarts(song.def, place).includes(line.section);
}

/**
 * Eine Runde: jede Stelle aus einem anderen Lied, Lieder, die man übt, öfter; die Tonarten
 * wechseln reihum. Bis zu zwei Stellen, die beim letzten Mal danebenlagen (`again`, die ältesten
 * zuerst), kommen an zufälligen Plätzen wieder (D-148), in einer anderen Tonart als damals und mit
 * neuen Liedern zur Wahl.
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  sound: SongWhichSound,
  place: SongWhichPlace,
  rng: Rng,
  size = SONG_WHICH_ROUND,
  again: readonly SongLine[] = [],
): WhichSnippet[] {
  const weight = (songId: string) => snippetSongWeight(progress.get(songId));
  const pending = pickAgain(again, (line) => againFits(line, place), Math.min(AGAIN_MAX, size));
  const used = new Set(pending.map((line) => line.songId));
  const drawKey = keyRotation(rng);
  let pool = SONGS.filter((def) => !used.has(def.id) && placeStarts(def, place).length > 0);
  const fresh: WhichSnippet[] = [];
  while (fresh.length < size - pending.length && pool.length > 0) {
    const def = rng.weighted(
      pool,
      pool.map((d) => weight(d.id)),
    );
    pool = pool.filter((d) => d.id !== def.id);
    const section = rng.pick(placeStarts(def, place));
    fresh.push(
      makeSnippet(def.id, section, drawKey(def.mode), pickChoices(def, sound, weight, rng)),
    );
  }
  const back = pending.map((line): WhichSnippet => {
    const { def } = requireSong(line.songId);
    return {
      ...makeSnippet(
        def.id,
        line.section,
        drawKey(def.mode, line.key),
        pickChoices(def, sound, weight, rng),
      ),
      again: true,
    };
  });
  return mixIn(fresh, back, rng);
}

export function isRightAnswer(snippet: Pick<WhichSnippet, 'songId'>, answer: string): boolean {
  return answer === snippet.songId;
}

/** Das Lied einer Stelle oder einer Antwort (für Titel und Herkunft in der Anzeige). */
export function whichSong(songId: string): SongDef {
  return requireSong(songId).def;
}

function inKey(snippet: Pick<WhichSnippet, 'songId' | 'key'>): SongInKey {
  return songInKey(snippet.songId, snippet.key);
}

/**
 * Nur Rhythmus: ein Ton aus der Mitte der Stelle (der mittlere ihrer Töne, nach der Höhe), damit
 * sie in ihrer Lage bleibt.
 */
export function rhythmPitch(sk: SongInKey, range: SongSection): number {
  const pitches = sk.notes.slice(range.start, range.end).sort((a, b) => a - b);
  return pitches[Math.floor((pitches.length - 1) / 2)] ?? sk.tonic;
}

function onDownbeat(beat: number, bar: number): boolean {
  const bars = beat / bar;
  return Math.abs(bars - Math.round(bars)) < 1e-6;
}

/**
 * Die Frage, ohne Begleitung (sie verriete Töne und Harmonie): die Stelle als Melodie wie im Lied,
 * nur mit ihren Tönen (jeder einen Schlag lang, ohne Pausen) oder nur mit ihrem Rhythmus (alle auf
 * einem Ton, die Eins jedes Taktes etwas lauter).
 */
export function questionMusical(snippet: WhichSnippet, sound: SongWhichSound): Musical {
  const sk = inKey(snippet);
  switch (sound) {
    case 'melody':
      return songMusical(sk, snippet.range, false);
    case 'pitches': {
      const pitches = sk.notes.slice(snippet.range.start, snippet.range.end);
      return {
        notes: pitches.map((pitch, i) => ({ beat: i, beats: 1, pitch, vel: 0.8, tag: 'melody' })),
        length: pitches.length,
      };
    }
    case 'rhythm': {
      const melody = songMusical(sk, snippet.range, false);
      const from = sk.song.notes[snippet.range.start]?.beat ?? 0;
      const pitch = rhythmPitch(sk, snippet.range);
      return {
        ...melody,
        notes: melody.notes.map((n) => ({
          ...n,
          pitch,
          vel: onDownbeat(from + n.beat, sk.song.bar) ? DOWNBEAT_VEL : OFFBEAT_VEL,
        })),
      };
    }
  }
}

/** Tempo der Frage: wie im Lied, nur die Töne gleichmäßig in {@link PITCHES_TEMPO}. */
export function questionTempo(
  snippet: Pick<WhichSnippet, 'songId'>,
  sound: SongWhichSound,
): number {
  return sound === 'pitches' ? PITCHES_TEMPO : whichSong(snippet.songId).tempo;
}

/** Die Stelle wie im Lied, mit Begleitung, wo das Lied eine hat (nach dem Prüfen). */
export function passageMusical(snippet: Pick<WhichSnippet, 'songId' | 'key' | 'range'>): Musical {
  const sk = inKey(snippet);
  return songMusical(sk, snippet.range, hasAccompaniment(sk));
}

/**
 * Das ganze Lied in der Tonart der Stelle, mit Begleitung, wo es eine hat (nach dem Prüfen): So
 * hört man, wo die Stelle im Lied steht, und lernt ein Lied kennen, das man noch nicht kannte.
 */
export function wholeSongMusical(snippet: Pick<WhichSnippet, 'songId' | 'key'>): Musical {
  const sk = inKey(snippet);
  return songMusical(sk, { start: 0, end: sk.notes.length }, hasAccompaniment(sk));
}

/**
 * Zum Vergleich die gewählte Antwort: der Anfang des anderen Liedes, an dem man ein Lied am
 * ehesten erkennt, mit demselben Grundton wie die Stelle (im eigenen Tongeschlecht des Liedes).
 */
export function choiceSnippet(snippet: Pick<WhichSnippet, 'key'>, songId: string): WhichSnippet {
  const { mode } = whichSong(songId);
  return makeSnippet(songId, 0, { tonic: snippet.key.tonic, mode }, []);
}

/** Pause zwischen deiner Wahl und der Stelle beim Unterschied (Schläge im Tempo der Stelle). */
export const DIFFERENCE_GAP = 1.5;

/** Musik für ein anderes Tempo umgeschrieben: Bei `to` klingt sie so schnell wie vorher bei `from`. */
export function retimed(musical: Musical, from: number, to: number): Musical {
  const factor = to / from;
  return {
    notes: musical.notes.map((n) => ({ ...n, beat: n.beat * factor, beats: n.beats * factor })),
    length: musicalLength(musical) * factor,
  };
}

/**
 * Unterschied hören: erst der Anfang des gewählten Liedes, dann die Stelle wie im Lied, jedes in
 * seinem eigenen Tempo, gespielt in `tempo` (dem der Stelle). `first`: so viele Töne der Melodie
 * gehören zur Wahl, die übrigen zur Stelle.
 */
export function differenceMusical(
  snippet: WhichSnippet,
  answer: string,
): { musical: Musical; tempo: number; first: number } {
  const tempo = whichSong(snippet.songId).tempo;
  const choice = choiceSnippet(snippet, answer);
  const yours = retimed(passageMusical(choice), whichSong(answer).tempo, tempo);
  return {
    musical: appendMusical(
      { ...yours, length: musicalLength(yours) + DIFFERENCE_GAP },
      passageMusical(snippet),
    ),
    tempo,
    first: choice.range.end - choice.range.start,
  };
}

/** Erkannte Stellen einer Runde. */
export function roundScore(snippets: readonly WhichSnippet[], answers: readonly string[]): number {
  return snippets.filter((s, i) => {
    const answer = answers[i];
    return answer !== undefined && isRightAnswer(s, answer);
  }).length;
}
