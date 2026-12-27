/**
 * Noten zum Mitlesen (D-169): ein Lied aus dem Liederbuch als Notenbild in der gewählten Tonart,
 * die Akkorde über den Noten, dazu die Takte in Liedzeit, damit beim Anhören der klingende Takt
 * mitleuchten kann.
 */

import { degreePitchClass, keySignature, type KeyRef, type Mode } from '@/theory/keys';
import { splitDuration, type Melody, type MelodyEvent } from '@/theory/melody';
import { midiOf, parseNote, withOctave, type Letter, type NoteName } from '@/theory/pitch';
import { TPQ } from '@/theory/rhythm';
import { keySpeller } from '@/theory/spelling';
import type { SongInKey } from './songbook';
import { chordChanges, melodyTokens, type SongChord } from './songs';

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

/**
 * Benennt MIDI-Töne eines Lieds in seiner Tonart (D-173): Liedtöne wie im Notenbild (Gis in
 * a-Moll), alles andere nach der Tonart. Für Meldungen wie „Richtig: gis¹“ im Liederbuch.
 */
export function songSpeller(sk: SongInKey): (midi: number) => NoteName {
  const pcs = melodyTokens(sk.song.def).flatMap((token) =>
    token.name === null
      ? []
      : [parseNote(spellInKey(token.name, sk.song.def.mode, sk.key, sk.shift)).pc],
  );
  return keySpeller(sk.key, pcs);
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

/** Ein Ton (oder eine Pause, `pitch` null) mit Schreibweise und Zeit in Vierteln. */
export interface SheetSpan {
  pitch: NoteName | null;
  beat: number;
  beats: number;
}

/** Was zum Notenbild einer Melodie gehört; alle Zeiten in Vierteln. */
export interface SheetSource {
  meter: string;
  /** Takt in Vierteln; Taktstriche liegen bei Vielfachen davon. */
  bar: number;
  /** Pause vor dem Auftakt (0 = ohne Auftakt). */
  lead: number;
  /** Ende des letzten Takts. */
  length: number;
  /** Töne und Pausen lückenlos von `lead` bis `length`. */
  spans: readonly SheetSpan[];
  chords: readonly SongChord[];
  key: KeyRef;
}

/**
 * Melodie als Noten. Noten und Pausen werden an Taktstrichen und Akkordwechseln geteilt (Noten mit
 * Haltebogen), damit jedes Akkordsymbol über dem Ton steht, mit dem sein Akkord beginnt.
 */
export function sheetOf(source: SheetSource): SongSheet {
  const { bar, lead, length } = source;

  // Takte: bei Auftakt zuerst der angefangene Takt.
  const bars: SheetBar[] = [];
  for (let start = lead; start < length - EPS;) {
    const end = Math.min(length, (Math.floor(start / bar + EPS) + 1) * bar);
    bars.push({ start, end });
    start = end;
  }

  // Ein Akkord, der schon während der Auftaktpause beginnt, steht über dem ersten Ton.
  const changes = new Map<number, string>();
  for (const change of chordChanges({ chords: source.chords })) {
    if (change.token !== null) changes.set(round(Math.max(change.beat, lead)), change.token);
  }
  const cuts = [...new Set([...bars.map((b) => round(b.start)), ...changes.keys()])].sort(
    (a, b) => a - b,
  );

  const events: MelodyEvent[] = [];
  const chords: (string | null)[] = [];
  for (const span of source.spans) {
    const start = round(span.beat);
    const end = round(span.beat + span.beats);
    const points = [start, ...cuts.filter((c) => c > start + EPS && c < end - EPS), end];
    const { pitch } = span;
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
      meter: source.meter,
      pickup: lead > 0 ? Math.round((bar - lead) * TPQ) : 0,
      events,
    },
    chords,
    bars,
    signature: keySignature(source.key),
  };
}

/**
 * Das ganze Lied als Noten in der Tonart, die Takte in Liedzeit. Eine Pause am Anfang, kürzer als
 * ein Takt, wird zum Auftakt.
 */
export function songSheet(sk: SongInKey): SongSheet {
  const { song } = sk;
  const tokens = melodyTokens(song.def);
  const head = tokens[0];
  const lead = head?.name === null && head.beats < song.bar - EPS ? head.beats : 0;
  const body = lead > 0 ? tokens.slice(1) : tokens;
  return sheetOf({
    meter: song.def.meter,
    bar: song.bar,
    lead,
    length: song.length,
    spans: body.map((token) => ({
      pitch: token.name === null ? null : spellInKey(token.name, song.def.mode, sk.key, sk.shift),
      beat: token.beat,
      beats: token.beats,
    })),
    chords: song.chords,
    key: sk.key,
  });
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
