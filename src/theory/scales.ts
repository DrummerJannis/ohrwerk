import { transpose, withOctave, pitchClassOf, type NoteName, type PitchClass } from './pitch';

export type ScaleId =
  | 'dur'
  | 'moll'
  | 'mollHarmonisch'
  | 'mollMelodisch'
  | 'ionisch'
  | 'dorisch'
  | 'phrygisch'
  | 'lydisch'
  | 'mixolydisch'
  | 'aeolisch'
  | 'lokrisch'
  | 'pentaDur'
  | 'pentaMoll'
  | 'blues'
  | 'durBlues'
  | 'ganzton'
  | 'htgt'
  | 'gtht'
  | 'alteriert'
  | 'lydischB7'
  | 'phrygischDur'
  | 'dorischB2'
  | 'lydischUebm'
  | 'mixolydischB6'
  | 'lokrisch2'
  | 'bebopDur'
  | 'bebopDominant'
  | 'chromatisch';

export type ScaleGroup =
  'grundlagen' | 'kirchentonarten' | 'pentatonikBlues' | 'symmetrisch' | 'jazz';

export interface ScaleDef {
  id: ScaleId;
  name: string;
  group: ScaleGroup;
  /** Intervalle vom Grundton (tonal-Notation), aufsteigend, ohne Oktave. */
  intervals: readonly string[];
  /** Kurze Hörhilfe: das charakteristische Merkmal. */
  hint: string;
}

function scale(
  id: ScaleId,
  name: string,
  group: ScaleGroup,
  intervals: string,
  hint: string,
): ScaleDef {
  return { id, name, group, intervals: intervals.split(' '), hint };
}

export const SCALES: readonly ScaleDef[] = [
  scale('dur', 'Dur', 'grundlagen', '1P 2M 3M 4P 5P 6M 7M', 'große Terz, Leitton zum Grundton'),
  scale(
    'moll',
    'natürliches Moll',
    'grundlagen',
    '1P 2M 3m 4P 5P 6m 7m',
    'kleine Terz, kleine Sexte, kein Leitton',
  ),
  scale(
    'mollHarmonisch',
    'harmonisches Moll',
    'grundlagen',
    '1P 2M 3m 4P 5P 6m 7M',
    'übermäßige Sekunde zwischen 6 und 7',
  ),
  scale(
    'mollMelodisch',
    'melodisches Moll',
    'grundlagen',
    '1P 2M 3m 4P 5P 6M 7M',
    'Moll-Terz, sonst wie Dur',
  ),
  scale('ionisch', 'ionisch', 'kirchentonarten', '1P 2M 3M 4P 5P 6M 7M', 'gleich Dur'),
  scale('dorisch', 'dorisch', 'kirchentonarten', '1P 2M 3m 4P 5P 6M 7m', 'Moll mit großer Sexte'),
  scale(
    'phrygisch',
    'phrygisch',
    'kirchentonarten',
    '1P 2m 3m 4P 5P 6m 7m',
    'Moll mit kleiner Sekunde',
  ),
  scale(
    'lydisch',
    'lydisch',
    'kirchentonarten',
    '1P 2M 3M 4A 5P 6M 7M',
    'Dur mit übermäßiger Quarte',
  ),
  scale(
    'mixolydisch',
    'mixolydisch',
    'kirchentonarten',
    '1P 2M 3M 4P 5P 6M 7m',
    'Dur mit kleiner Septime',
  ),
  scale(
    'aeolisch',
    'äolisch',
    'kirchentonarten',
    '1P 2M 3m 4P 5P 6m 7m',
    'gleich natürliches Moll',
  ),
  scale(
    'lokrisch',
    'lokrisch',
    'kirchentonarten',
    '1P 2m 3m 4P 5d 6m 7m',
    'verminderte Quinte über dem Grundton',
  ),
  scale(
    'pentaDur',
    'Dur-Pentatonik',
    'pentatonikBlues',
    '1P 2M 3M 5P 6M',
    'fünf Töne, keine Halbtöne',
  ),
  scale(
    'pentaMoll',
    'Moll-Pentatonik',
    'pentatonikBlues',
    '1P 3m 4P 5P 7m',
    'fünf Töne, kleine Terz',
  ),
  scale(
    'blues',
    'Blues-Tonleiter',
    'pentatonikBlues',
    '1P 3m 4P 5d 5P 7m',
    'Moll-Pentatonik plus blue note ♭5',
  ),
  scale(
    'durBlues',
    'Dur-Blues-Tonleiter',
    'pentatonikBlues',
    '1P 2M 3m 3M 5P 6M',
    'Dur-Pentatonik plus ♭3',
  ),
  scale('ganzton', 'Ganztonleiter', 'symmetrisch', '1P 2M 3M 4A 5A 7m', 'nur Ganztöne, schwebend'),
  scale(
    'htgt',
    'vermindert (Halbton–Ganzton)',
    'symmetrisch',
    '1P 2m 3m 3M 4A 5P 6M 7m',
    'Halbton und Ganzton im Wechsel, beginnt mit Halbton',
  ),
  scale(
    'gtht',
    'vermindert (Ganzton–Halbton)',
    'symmetrisch',
    '1P 2M 3m 4P 5d 6m 6M 7M',
    'Ganzton und Halbton im Wechsel, beginnt mit Ganzton',
  ),
  scale(
    'alteriert',
    'alteriert',
    'jazz',
    '1P 2m 2A 3M 4A 6m 7m',
    'alle Spannungen alteriert: ♭9, ♯9, ♯11, ♭13',
  ),
  scale('lydischB7', 'lydisch ♭7', 'jazz', '1P 2M 3M 4A 5P 6M 7m', 'lydisch mit kleiner Septime'),
  scale(
    'phrygischDur',
    'Phrygisch-Dur',
    'jazz',
    '1P 2m 3M 4P 5P 6m 7m',
    'kleine Sekunde und große Terz',
  ),
  scale('dorischB2', 'dorisch ♭2', 'jazz', '1P 2m 3m 4P 5P 6M 7m', 'dorisch mit kleiner Sekunde'),
  scale(
    'lydischUebm',
    'lydisch übermäßig',
    'jazz',
    '1P 2M 3M 4A 5A 6M 7M',
    'lydisch mit übermäßiger Quinte',
  ),
  scale(
    'mixolydischB6',
    'mixolydisch ♭6',
    'jazz',
    '1P 2M 3M 4P 5P 6m 7m',
    'mixolydisch mit kleiner Sexte',
  ),
  scale('lokrisch2', 'lokrisch ♮2', 'jazz', '1P 2M 3m 4P 5d 6m 7m', 'lokrisch mit großer Sekunde'),
  scale(
    'bebopDur',
    'Bebop-Dur',
    'jazz',
    '1P 2M 3M 4P 5P 6m 6M 7M',
    'Dur mit chromatischem Durchgang ♭6',
  ),
  scale(
    'bebopDominant',
    'Bebop-Dominant',
    'jazz',
    '1P 2M 3M 4P 5P 6M 7m 7M',
    'mixolydisch mit Durchgang zur großen Septime',
  ),
  scale(
    'chromatisch',
    'chromatisch',
    'symmetrisch',
    '1P 2m 2M 3m 3M 4P 4A 5P 6m 6M 7m 7M',
    'alle zwölf Halbtöne',
  ),
];

const BY_ID = new Map(SCALES.map((s) => [s.id, s]));

export function scaleDef(id: ScaleId): ScaleDef {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unbekannte Tonleiter: ${id}`);
  return found;
}

export function isScaleId(value: string): value is ScaleId {
  return BY_ID.has(value as ScaleId);
}

/** Aufsteigende Tonleiter ab `tonic` (mit Oktave), optional inklusive Schlusston. */
export function scaleNotes(tonic: NoteName, id: ScaleId, withOctaveTop = true): NoteName[] {
  const notes = scaleDef(id).intervals.map((iv) => transpose(tonic, iv));
  return withOctaveTop ? [...notes, transpose(tonic, '8P')] : notes;
}

/** Tonklassen einer Tonleiter, Grundton zuerst. */
export function scalePitchClasses(tonic: PitchClass, id: ScaleId): PitchClass[] {
  return scaleNotes(withOctave(tonic, 4), id, false).map(pitchClassOf);
}

/** Melodisches Moll abwärts klingt wie natürliches Moll (klassische Lehre). */
export function melodicMinorDescending(tonic: NoteName): NoteName[] {
  return scaleNotes(tonic, 'moll').reverse();
}
