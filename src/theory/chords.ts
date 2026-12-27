import { pitchClassLabel, type NoteNaming } from './names';
import {
  midiOf,
  parsePitchClass,
  pitchClassOf,
  transpose,
  withOctave,
  type NoteName,
  type PitchClass,
} from './pitch';

export type ChordTypeId =
  | 'dur'
  | 'moll'
  | 'verm'
  | 'uebm'
  | 'sus2'
  | 'sus4'
  | 'maj7'
  | 'dom7'
  | 'm7'
  | 'm7b5'
  | 'dim7'
  | 'mMaj7'
  | '7sus4'
  | 'maj7s5'
  | '6'
  | 'm6'
  | 'add9'
  | '9'
  | 'maj9'
  | 'm9'
  | '11'
  | 'm11'
  | '13'
  | '7b9'
  | '7s9'
  | '7s11'
  | '7b13'
  | '7alt';

export type ChordFamily = 'triad' | 'seventh' | 'extended';

export interface ChordType {
  id: ChordTypeId;
  family: ChordFamily;
  /** Deutscher Name, z. B. „Dominantseptakkord“. */
  name: string;
  /** Akkordsymbol-Endung, z. B. 'm7♭5'. Leer = Dur-Dreiklang. */
  suffix: string;
  /** Alternative Schreibweise des Symbols, z. B. 'ø'. */
  altSuffix?: string;
  /** Intervalle vom Grundton in tonal-Notation, aufsteigend. */
  intervals: readonly string[];
  /** Für Stufen-/Funktionsbezeichnungen: Grundcharakter des Dreiklangs. */
  quality: 'major' | 'minor' | 'diminished' | 'augmented' | 'suspended';
}

function chord(
  id: ChordTypeId,
  family: ChordFamily,
  name: string,
  suffix: string,
  intervals: string,
  quality: ChordType['quality'],
  altSuffix?: string,
): ChordType {
  const base = { id, family, name, suffix, intervals: intervals.split(' '), quality };
  return altSuffix === undefined ? base : { ...base, altSuffix };
}

export const CHORD_TYPES: readonly ChordType[] = [
  chord('dur', 'triad', 'Dur', '', '1P 3M 5P', 'major'),
  chord('moll', 'triad', 'Moll', 'm', '1P 3m 5P', 'minor'),
  chord('verm', 'triad', 'vermindert', '°', '1P 3m 5d', 'diminished', 'dim'),
  chord('uebm', 'triad', 'übermäßig', '+', '1P 3M 5A', 'augmented', 'aug'),
  chord('sus2', 'triad', 'sus2 (Sekundvorhalt)', 'sus2', '1P 2M 5P', 'suspended'),
  chord('sus4', 'triad', 'sus4 (Quartvorhalt)', 'sus4', '1P 4P 5P', 'suspended'),
  chord('maj7', 'seventh', 'großer Septakkord', 'maj7', '1P 3M 5P 7M', 'major', 'Δ7'),
  chord('dom7', 'seventh', 'Dominantseptakkord', '7', '1P 3M 5P 7m', 'major'),
  chord('m7', 'seventh', 'Moll-Septakkord', 'm7', '1P 3m 5P 7m', 'minor'),
  chord('m7b5', 'seventh', 'halbverminderter Septakkord', 'm7♭5', '1P 3m 5d 7m', 'diminished', 'ø'),
  chord('dim7', 'seventh', 'verminderter Septakkord', '°7', '1P 3m 5d 7d', 'diminished', 'dim7'),
  chord('mMaj7', 'seventh', 'Moll mit großer Septime', 'mMaj7', '1P 3m 5P 7M', 'minor'),
  chord(
    '7sus4',
    'seventh',
    'Dominantseptakkord mit Quartvorhalt',
    '7sus4',
    '1P 4P 5P 7m',
    'suspended',
  ),
  chord('maj7s5', 'seventh', 'übermäßiger großer Septakkord', 'maj7♯5', '1P 3M 5A 7M', 'augmented'),
  chord('6', 'seventh', 'Dur mit Sexte', '6', '1P 3M 5P 6M', 'major'),
  chord('m6', 'seventh', 'Moll mit Sexte', 'm6', '1P 3m 5P 6M', 'minor'),
  chord('add9', 'extended', 'Dur mit None', 'add9', '1P 3M 5P 9M', 'major'),
  chord('9', 'extended', 'Dominantseptnonakkord', '9', '1P 3M 5P 7m 9M', 'major'),
  chord('maj9', 'extended', 'großer Septnonakkord', 'maj9', '1P 3M 5P 7M 9M', 'major'),
  chord('m9', 'extended', 'Moll-Septnonakkord', 'm9', '1P 3m 5P 7m 9M', 'minor'),
  chord('11', 'extended', 'Undezimakkord (ohne Terz)', '11', '1P 5P 7m 9M 11P', 'suspended'),
  chord('m11', 'extended', 'Moll-Undezimakkord', 'm11', '1P 3m 5P 7m 9M 11P', 'minor'),
  chord('13', 'extended', 'Tredezimakkord', '13', '1P 3M 5P 7m 9M 13M', 'major'),
  chord('7b9', 'extended', 'Dominantseptakkord mit kleiner None', '7♭9', '1P 3M 5P 7m 9m', 'major'),
  chord(
    '7s9',
    'extended',
    'Dominantseptakkord mit übermäßiger None',
    '7♯9',
    '1P 3M 5P 7m 9A',
    'major',
  ),
  chord(
    '7s11',
    'extended',
    'Dominantseptakkord mit übermäßiger Undezime',
    '7♯11',
    '1P 3M 5P 7m 11A',
    'major',
  ),
  chord(
    '7b13',
    'extended',
    'Dominantseptakkord mit kleiner Tredezime',
    '7♭13',
    '1P 3M 5P 7m 13m',
    'major',
  ),
  chord('7alt', 'extended', 'alterierter Dominantseptakkord', '7alt', '1P 3M 7m 9A 13m', 'major'),
];

const BY_ID = new Map(CHORD_TYPES.map((c) => [c.id, c]));

export function chordType(id: ChordTypeId): ChordType {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unbekannter Akkordtyp: ${id}`);
  return found;
}

export function isChordTypeId(value: string): value is ChordTypeId {
  return BY_ID.has(value as ChordTypeId);
}

/** Töne eines Akkords in enger Lage (Grundstellung) ab einem Grundton mit Oktave. */
export function chordNotes(root: NoteName, type: ChordTypeId): NoteName[] {
  return chordType(type).intervals.map((iv) => transpose(root, iv));
}

/** Tonklassen eines Akkords (ohne Oktave), Grundton zuerst. */
export function chordPitchClasses(root: PitchClass, type: ChordTypeId): PitchClass[] {
  const base = withOctave(root, 4);
  return chordNotes(base, type).map(pitchClassOf);
}

/** Bezeichnung der Umkehrung. Dreiklänge: 0–2, Vierklänge: 0–3. */
export function inversionName(inversion: number, noteCount: number): string {
  if (noteCount <= 3) {
    return (
      ['Grundstellung', 'Sextakkord', 'Quartsextakkord'][inversion] ??
      `${String(inversion)}. Umkehrung`
    );
  }
  return (
    ['Grundstellung', 'Quintsextakkord', 'Terzquartakkord', 'Sekundakkord'][inversion] ??
    `${String(inversion)}. Umkehrung`
  );
}

/** Generalbass-Bezifferung der Umkehrung (für Stufen-Symbole). */
export function inversionFigure(inversion: number, noteCount: number): string {
  if (noteCount <= 3) return ['', '6', '6/4'][inversion] ?? '';
  return ['7', '6/5', '4/3', '2'][inversion] ?? '';
}

/**
 * Umkehrung einer Akkordlage: die untersten `inversion` Töne wandern eine Oktave höher.
 * Erwartet aufsteigend sortierte Töne in enger Lage.
 */
export function invert(notes: readonly NoteName[], inversion: number): NoteName[] {
  if (inversion < 0 || inversion >= notes.length) {
    throw new Error(`Umkehrung ${String(inversion)} passt nicht zu ${String(notes.length)} Tönen`);
  }
  const moved = notes.slice(0, inversion).map((n) => transpose(n, '8P'));
  return [...notes.slice(inversion), ...moved];
}

/** Akkordsymbol, z. B. 'Fism7', 'B7' (deutsch für Hb7), 'C/E'. */
export function chordSymbol(
  root: PitchClass,
  type: ChordTypeId,
  naming: NoteNaming = 'de',
  options: { bass?: PitchClass; alt?: boolean } = {},
): string {
  const t = chordType(type);
  const suffix = options.alt && t.altSuffix !== undefined ? t.altSuffix : t.suffix;
  const rootName = pitchClassLabel(root, naming);
  const slash =
    options.bass !== undefined && parsePitchClass(options.bass).pc !== parsePitchClass(root).pc
      ? `/${pitchClassLabel(options.bass, naming)}`
      : '';
  return `${rootName}${suffix}${slash}`;
}

/** Dreiklänge, deren Typname allein nicht hinter den Grundton passt. */
const LONG_NAMES: Partial<Record<ChordTypeId, (root: string) => string>> = {
  verm: (root) => `verminderter Dreiklang auf ${root}`,
  uebm: (root) => `übermäßiger Dreiklang auf ${root}`,
  sus2: (root) => `${root} mit Sekundvorhalt`,
  sus4: (root) => `${root} mit Quartvorhalt`,
};

/**
 * Akkordname in Worten wie in deutschen Harmonielehren: „Fis-Dur“, „es-Moll“, „C-Dur mit None“,
 * „d-Moll-Septakkord“ (Moll-Akkorde mit kleinem Grundton), sonst „Dominantseptakkord auf G“.
 */
export function chordLongName(
  root: PitchClass,
  type: ChordTypeId,
  naming: NoteNaming = 'de',
): string {
  const rootName = pitchClassLabel(root, naming);
  const special = LONG_NAMES[type];
  if (special) return special(rootName);
  const name = chordType(type).name;
  if (name.startsWith('Dur')) return `${rootName}-${name}`;
  if (name.startsWith('Moll')) {
    return `${rootName.charAt(0).toLowerCase()}${rootName.slice(1)}-${name}`;
  }
  return `${name} auf ${rootName}`;
}

/** Spannweite einer Akkordlage in Halbtönen. */
export function chordSpan(notes: readonly NoteName[]): number {
  if (notes.length === 0) return 0;
  const midis = notes.map(midiOf);
  return Math.max(...midis) - Math.min(...midis);
}
