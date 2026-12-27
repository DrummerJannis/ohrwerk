import { Interval, Note } from 'tonal';

/** Gespellter Ton in wissenschaftlicher Schreibweise, z. B. 'F#4', 'Bb3', 'Cbb5'. */
export type NoteName = string;
/** Tonklasse ohne Oktave, z. B. 'F#', 'Bb'. */
export type PitchClass = string;

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export interface ParsedNote {
  letter: Letter;
  /** Vorzeichen: -2 (Doppel-b) … +2 (Doppelkreuz). */
  alt: number;
  /** Oktave nach wissenschaftlicher Zählung (C4 = eingestrichenes c). */
  oct: number;
  pc: PitchClass;
  midi: number;
  name: NoteName;
}

export function parseNote(note: NoteName): ParsedNote {
  const n = Note.get(note);
  if (n.empty || n.oct === undefined || n.midi === null) {
    throw new Error(`Ungültiger Ton: ${note}`);
  }
  return {
    letter: n.letter as Letter,
    alt: n.alt,
    oct: n.oct,
    pc: n.pc,
    midi: n.midi,
    name: n.name,
  };
}

export function parsePitchClass(pc: PitchClass): { letter: Letter; alt: number; pc: PitchClass } {
  const n = Note.get(pc);
  if (n.empty) throw new Error(`Ungültige Tonklasse: ${pc}`);
  return { letter: n.letter as Letter, alt: n.alt, pc: n.pc };
}

export function midiOf(note: NoteName): number {
  return parseNote(note).midi;
}

/**
 * MIDI-Wert oder null, wenn der Ton ungültig ist oder außerhalb von 0–127 läge (etwa Ces-1).
 * Für Schleifen über Oktaven, die am Rand des Bereichs auf solche Töne stoßen können.
 */
export function midiOrNull(note: NoteName): number | null {
  const n = Note.get(note);
  return n.empty || n.oct === undefined ? null : n.midi;
}

export function pitchClassOf(note: NoteName): PitchClass {
  return parseNote(note).pc;
}

/** Halbtonlage 0–11 einer Tonklasse (C = 0). */
export function chromaOf(pcOrNote: string): number {
  const n = Note.get(pcOrNote);
  if (n.empty) throw new Error(`Ungültiger Ton: ${pcOrNote}`);
  return n.chroma;
}

/** Transponiert mit korrekter Schreibweise. Intervall in tonal-Notation, z. B. '3m', '-5P', '9M'. */
export function transpose(note: string, interval: string): string {
  const result = Note.transpose(note, interval);
  if (!result) throw new Error(`Transposition fehlgeschlagen: ${note} + ${interval}`);
  return result;
}

/**
 * Tonklasse einen Halbton höher (+1) oder tiefer (−1) auf demselben Buchstaben: E → Es, G → Gis.
 * Wo das unüblich wäre, die einfache Schreibweise: F tiefer ist E (nicht Fes), H höher ist C.
 */
export function alterPitchClass(pc: PitchClass, by: 1 | -1): PitchClass {
  return Note.simplify(transpose(parsePitchClass(pc).pc, by > 0 ? '1A' : '-1A'));
}

/** Ton aus Tonklasse und Oktave, z. B. ('F#', 4) → 'F#4'. */
export function withOctave(pc: PitchClass, oct: number): NoteName {
  return `${parsePitchClass(pc).pc}${oct}`;
}

/**
 * Setzt eine Tonklasse in die Oktave, deren MIDI-Wert am nächsten an `target` liegt
 * (bei Gleichstand die tiefere).
 */
export function nearestNote(pc: PitchClass, target: number): NoteName {
  const { pc: clean } = parsePitchClass(pc);
  const approxOct = Math.floor(target / 12) - 1;
  let best: NoteName = `${clean}${approxOct}`;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let oct = approxOct - 1; oct <= approxOct + 1; oct++) {
    const candidate = `${clean}${oct}`;
    const midi = midiOrNull(candidate);
    if (midi === null) continue;
    const dist = Math.abs(midi - target);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }
  return best;
}

/** Kleinste Lage von `pc`, die mindestens `minMidi` ist. */
export function noteAtOrAbove(pc: PitchClass, minMidi: number): NoteName {
  const { pc: clean } = parsePitchClass(pc);
  for (let oct = Math.floor(minMidi / 12) - 2; oct < 11; oct++) {
    const candidate = `${clean}${oct}`;
    const midi = midiOrNull(candidate);
    if (midi !== null && midi >= minMidi) return candidate;
  }
  throw new Error(`Kein ${pc} oberhalb von ${minMidi}`);
}

/** Frequenz in Hz. `pitch` darf Nachkommastellen haben (Hundertstel = Cent). */
export function midiToFrequency(pitch: number, a4 = 440): number {
  return a4 * Math.pow(2, (pitch - 69) / 12);
}

export function frequencyToMidi(frequency: number, a4 = 440): number {
  return 69 + 12 * Math.log2(frequency / a4);
}

/** Abstand in Cent zwischen zwei Frequenzen (positiv = b höher). */
export function centsBetween(a: number, b: number): number {
  return 1200 * Math.log2(b / a);
}

/** Anzahl Vorzeichen einer Schreibweise (für „einfachste Schreibweise“). */
export function accidentalCount(note: string): number {
  return Math.abs(Note.get(note).alt);
}

/** Halbtonabstand zweier gespellter Töne (b − a). */
export function semitonesBetween(a: NoteName, b: NoteName): number {
  return midiOf(b) - midiOf(a);
}

/** tonal-Intervall zwischen zwei Tönen, z. B. ('C4', 'Eb4') → '3m'. */
export function intervalName(a: NoteName, b: NoteName): string {
  return Interval.distance(a, b);
}

const COMMON_SPELLING = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const SHARP_SPELLING = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_SPELLING = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/**
 * Ton zu einer MIDI-Zahl ohne Tonart-Zusammenhang (z. B. für die Klaviatur).
 * „common“ nutzt die gebräuchlichsten Namen: Cis, Es, Fis, As, B.
 */
export function midiToNote(
  midi: number,
  spelling: 'common' | 'sharps' | 'flats' = 'common',
): NoteName {
  const m = Math.round(midi);
  const table =
    spelling === 'sharps' ? SHARP_SPELLING : spelling === 'flats' ? FLAT_SPELLING : COMMON_SPELLING;
  const pc = table[((m % 12) + 12) % 12] ?? 'C';
  return `${pc}${String(Math.floor(m / 12) - 1)}`;
}

/** true für Tasten mit Vorzeichen (schwarze Tasten). */
export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(((Math.round(midi) % 12) + 12) % 12);
}
