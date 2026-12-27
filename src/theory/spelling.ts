import { chordPitchClasses, type ChordTypeId } from './chords';
import { keyScale, keySignature, type KeyRef } from './keys';
import {
  chromaOf,
  LETTERS,
  midiOf,
  midiToNote,
  parseNote,
  parsePitchClass,
  withOctave,
  type Letter,
  type NoteName,
  type PitchClass,
} from './pitch';

/**
 * Schreibweise im Notenbild: Tonart-Vorzeichen und welche Versetzungszeichen vor einer Note
 * stehen müssen. Reine Daten, damit es ohne Notenschrift-Bibliothek testbar bleibt.
 */

/** Reihenfolge der Kreuze (Fis, Cis, Gis …) und der Bs (B, Es, As …). */
export const SHARP_ORDER: readonly Letter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export const FLAT_ORDER: readonly Letter[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/** Dur-Tonart zu einer Vorzeichenzahl (−7 … +7), wie VexFlow sie für die Vorzeichnung erwartet. */
const MAJOR_BY_SIGNATURE = [
  'Cb',
  'Gb',
  'Db',
  'Ab',
  'Eb',
  'Bb',
  'F',
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
];

export function signatureKeyName(signature: number): string {
  const name = MAJOR_BY_SIGNATURE[signature + 7];
  if (name === undefined) throw new Error(`Vorzeichenzahl außerhalb −7…7: ${String(signature)}`);
  return name;
}

/** Vorzeichnung je Stammton: +1 = Kreuz, −1 = B, 0 = ohne. */
export function signatureAlterations(signature: number): Record<Letter, number> {
  const result = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 } as Record<Letter, number>;
  const order = signature >= 0 ? SHARP_ORDER : FLAT_ORDER;
  const sign = signature >= 0 ? 1 : -1;
  for (let i = 0; i < Math.min(7, Math.abs(signature)); i++) {
    const letter = order[i];
    if (letter) result[letter] = sign;
  }
  return result;
}

/** Versetzungszeichen als Text: `#`, `b`, `##`, `bb` oder `n` (Auflösungszeichen). */
export type AccidentalMark = '#' | 'b' | '##' | 'bb' | 'n';

function markFor(alt: number): AccidentalMark {
  if (alt === 0) return 'n';
  if (alt === 1) return '#';
  if (alt === 2) return '##';
  if (alt === -1) return 'b';
  return 'bb';
}

/**
 * Welche Versetzungszeichen in einem Takt zu schreiben sind. Ein Zeichen gilt bis zum Taktende
 * für denselben Ton in derselben Oktave; die Vorzeichnung gilt überall.
 * `notes`: je Notenzeichen (Einzelton oder Akkord) die gespellten Töne.
 */
export function accidentalMarks(
  notes: readonly (readonly NoteName[])[],
  signature: number,
): (AccidentalMark | null)[][] {
  const key = signatureAlterations(signature);
  const current = new Map<string, number>();
  return notes.map((chord) =>
    chord.map((name) => {
      const note = parseNote(name);
      const slot = `${note.letter}${String(note.oct)}`;
      const valid = current.get(slot) ?? key[note.letter];
      if (note.alt === valid) return null;
      current.set(slot, note.alt);
      return markFor(note.alt);
    }),
  );
}

/** Stammton-Abstand (Intervallzahl − 1) zwischen zwei gespellten Tönen, nach oben gezählt. */
export function letterSteps(low: NoteName, high: NoteName): number {
  const a = parseNote(low);
  const b = parseNote(high);
  return b.oct * 7 + LETTERS.indexOf(b.letter) - (a.oct * 7 + LETTERS.indexOf(a.letter));
}

/** Ersatzschreibweise für Töne, die zu keiner vorgegebenen Tonklasse passen. */
export type Spelling = 'common' | 'sharps' | 'flats';

/**
 * Ein MIDI-Ton mit vorgegebenen Tonklassen benannt (D-173): Passt eine (gleiche Tonhöhenklasse),
 * heißt er so, und die Oktave folgt dem Buchstaben (His klingt wie c, Ces wie h). Sonst gilt die
 * Ersatzschreibweise. Die erste passende Tonklasse gewinnt.
 */
export function spellMidi(
  midi: number,
  pcs: readonly PitchClass[],
  fallback: Spelling = 'common',
): NoteName {
  const m = Math.round(midi);
  const chroma = ((m % 12) + 12) % 12;
  const pc = pcs.find((p) => chromaOf(p) === chroma);
  if (pc !== undefined) {
    const oct = Math.floor(m / 12) - 1;
    for (const o of [oct, oct + 1, oct - 1]) {
      const name = withOctave(pc, o);
      if (midiOf(name) === m) return name;
    }
  }
  return midiToNote(m, fallback);
}

/** Tonklassen einer Tonart, in Moll auch die erhöhte sechste und siebte Stufe (Leitton). */
export function keyPitchClasses(key: KeyRef): PitchClass[] {
  if (key.mode !== 'minor') return keyScale(key);
  return [...new Set([...keyScale(key), ...keyScale(key, 'melodic')])];
}

/** Ersatzschreibweise in einer Tonart: wie ihre Vorzeichen, ohne Vorzeichen die übliche. */
export function keyFallback(key: KeyRef): Spelling {
  const signature = keySignature(key);
  if (signature < 0) return 'flats';
  return signature > 0 ? 'sharps' : 'common';
}

/**
 * Ersatzschreibweise einer Tonmenge ohne Tonart (D-173): Überwiegen die Kreuze, heißen fremde
 * Töne auch mit Kreuz (gis neben cis – e – g), überwiegen die Bs, mit B; sonst die übliche.
 */
export function spellingOf(pcs: readonly PitchClass[]): Spelling {
  const balance = pcs.reduce((sum, pc) => sum + parsePitchClass(pc).alt, 0);
  if (balance > 0) return 'sharps';
  return balance < 0 ? 'flats' : 'common';
}

/**
 * Benennt MIDI-Töne in einer Tonart: gis in a-Moll, dis in E-Dur, des in As-Dur. `extra` (etwa
 * die Töne eines Lieds oder leiterfremde Akkordtöne) geht vor.
 */
export function keySpeller(
  key: KeyRef,
  extra: readonly PitchClass[] = [],
): (midi: number) => NoteName {
  const pcs = [...extra, ...keyPitchClasses(key)];
  const fallback = keyFallback(key);
  return (midi) => spellMidi(midi, pcs, fallback);
}

const ROOTS: Readonly<Record<Spelling, readonly PitchClass[]>> = {
  common: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  sharps: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
  flats: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'],
};

/** Zahl der Vorzeichen einer Tonklasse (Doppelkreuz zählt zwei). */
const accidentals = (pc: PitchClass) => pc.length - 1;

/**
 * Tonklassen eines Akkords ohne Tonart (D-173): Der Grundton heißt so, dass der Akkord mit
 * möglichst wenigen Vorzeichen auskommt, also Des-Dur statt Cis-Dur, aber cis-Moll statt des-Moll.
 * Bei Gleichstand gilt die übliche Schreibweise (Fis-Dur, Es-Dur).
 */
export function chordSpelling(rootMidi: number, type: ChordTypeId): PitchClass[] {
  const chroma = ((Math.round(rootMidi) % 12) + 12) % 12;
  let best: PitchClass[] | null = null;
  let bestCount = Number.POSITIVE_INFINITY;
  for (const spelling of ['common', 'sharps', 'flats'] as const) {
    const root = ROOTS[spelling][chroma] ?? 'C';
    const pcs = chordPitchClasses(root, type);
    const count = pcs.reduce((sum, pc) => sum + accidentals(pc), 0);
    if (count < bestCount) {
      best = pcs;
      bestCount = count;
    }
  }
  return best ?? chordPitchClasses(ROOTS.common[chroma] ?? 'C', type);
}
