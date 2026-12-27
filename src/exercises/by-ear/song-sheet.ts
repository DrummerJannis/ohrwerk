/**
 * Noten zum Mitlesen (D-169): ein Lied aus dem Liederbuch als Notenbild in der gewählten Tonart,
 * die Akkorde über den Noten, dazu die Takte in Liedzeit, damit beim Anhören der klingende Takt
 * mitleuchten kann.
 */

import { degreePitchClass, keySignature, type KeyRef, type Mode } from '@/theory/keys';
import { splitDuration, type Melody, type MelodyEvent } from '@/theory/melody';
import { midiOf, parseNote, withOctave, type Letter, type NoteName } from '@/theory/pitch';
import { TPQ } from '@/theory/rhythm';
import type { SongInKey } from './songbook';
import { chordChanges, melodyTokens } from './songs';

const EPS = 1e-9;

const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/**
 * Schreibweise eines Tons der Originallage (C-Dur bzw. a-Moll) in einer anderen Tonart: dieselbe
 * Stufe mit derselben Erhöhung oder Erniedrigung, so wie man das Lied in der neuen Tonart
 * schreibt (Gis in a-Moll ist in e-Moll ein Dis, in f-Moll ein E). `shift` ist der Abstand der
 * Lage in Halbtönen.
 */
export function spellInKey(name: NoteName, mode: Mode, key: KeyRef, shift: number): NoteName {
  const note = parseNote(name);
  const home = mode === 'major' ? 'C' : 'A';
  // In C-Dur und im natürlichen a-Moll ist jede Stufe ein Stammton: Das Vorzeichen des Tons ist
  // zugleich seine Abweichung von der Tonleiter.
  const degree = ((LETTERS.indexOf(note.letter) - LETTERS.indexOf(home) + 7) % 7) + 1;
  const pc = degreePitchClass(key, degree, note.alt);
  const target = note.midi + shift;
  // Die Oktave folgt dem Buchstaben: His3 klingt wie c¹, Ces5 wie h¹.
  for (const oct of [note.oct - 1, note.oct, note.oct + 1, note.oct + 2, note.oct - 2]) {
    const spelled = withOctave(pc, oct);
    if (midiOf(spelled) === target) return spelled;
  }
  throw new Error(`Keine Schreibweise für ${name} in ${key.tonic}`);
}

export interface SheetBar {
  /** Beginn in Liedzeit (Viertel ab Liedanfang, wie in `ParsedSong`). */
  start: number;
  end: number;
}

export interface SongSheet {
  /** Die Melodie in der Tonart, mit Auftakt und gebundenen Noten. */
  melody: Melody;
  /** Stufe des Akkords, der mit diesem Ereignis beginnt, sonst null (je Ereignis). */
  chords: (string | null)[];
  /** Takte des Notenbilds in Liedzeit, der erste bei Auftakt kürzer. */
  bars: SheetBar[];
  /** Vorzeichen der Tonart: Kreuze positiv, Bs negativ. */
  signature: number;
}

/**
 * Das ganze Lied als Noten. Eine Pause am Anfang, kürzer als ein Takt, wird zum Auftakt. Noten
 * und Pausen werden an Taktstrichen und Akkordwechseln geteilt (Noten mit Haltebogen), damit
 * jedes Akkordsymbol über dem Ton steht, mit dem sein Akkord beginnt.
 */
export function songSheet(sk: SongInKey): SongSheet {
  const { song } = sk;
  const bar = song.bar;
  const tokens = melodyTokens(song.def);
  const head = tokens[0];
  const lead = head?.name === null && head.beats < bar - EPS ? head.beats : 0;
  const body = lead > 0 ? tokens.slice(1) : tokens;

  // Takte in Liedzeit: bei Auftakt zuerst der angefangene Takt.
  const bars: SheetBar[] = [];
  for (let start = lead; start < song.length - EPS;) {
    const end = Math.min(song.length, (Math.floor(start / bar + EPS) + 1) * bar);
    bars.push({ start, end });
    start = end;
  }

  // Ein Akkord, der schon während der Auftaktpause beginnt, steht über dem ersten Ton.
  const changes = new Map<number, string>();
  for (const change of chordChanges(song)) {
    if (change.token !== null) changes.set(round(Math.max(change.beat, lead)), change.token);
  }
  const cuts = [...new Set([...bars.map((b) => round(b.start)), ...changes.keys()])].sort(
    (a, b) => a - b,
  );

  const events: MelodyEvent[] = [];
  const chords: (string | null)[] = [];
  for (const token of body) {
    const start = round(token.beat);
    const end = round(token.beat + token.beats);
    const points = [start, ...cuts.filter((c) => c > start + EPS && c < end - EPS), end];
    const pitch =
      token.name === null ? null : spellInKey(token.name, song.def.mode, sk.key, sk.shift);
    for (let i = 0; i + 1 < points.length; i++) {
      const from = points[i] ?? start;
      const to = points[i + 1] ?? end;
      const parts = splitDuration(Math.round((to - from) * TPQ));
      parts.forEach((part, k) => {
        const last = i + 2 === points.length && k === parts.length - 1;
        events.push({ pitch, value: part.value, dots: part.dots, tie: pitch !== null && !last });
        chords.push(k === 0 ? (changes.get(from) ?? null) : null);
      });
    }
  }

  return {
    melody: {
      meter: song.def.meter,
      pickup: lead > 0 ? Math.round((bar - lead) * TPQ) : 0,
      events,
    },
    chords,
    bars,
    signature: keySignature(sk.key),
  };
}

/** Viertel auf Sechzehntel genau (gegen Rundungsfehler beim Addieren). */
function round(beats: number): number {
  return Math.round(beats * 4) / 4;
}

/**
 * Takt des Notenbilds, der bei `beat` (Liedzeit) klingt, oder null davor und danach. Der
 * Auftakt zählt als erster Takt.
 */
export function sheetBarAt(sheet: Pick<SongSheet, 'bars'>, beat: number): number | null {
  const index = sheet.bars.findIndex((b) => beat >= b.start - EPS && beat < b.end - EPS);
  return index < 0 ? null : index;
}
