import { Key } from 'tonal';
import { pitchClassLabel, type NoteNaming } from './names';
import { parsePitchClass, transpose, withOctave, pitchClassOf, type PitchClass } from './pitch';
import type { ChordTypeId } from './chords';
import { scalePitchClasses, type ScaleId } from './scales';

export type Mode = 'major' | 'minor';

export interface KeyRef {
  tonic: PitchClass;
  mode: Mode;
}

/** tonal berechnet für jede Tonart alle Akkorde und Leitern mit; die Vorzeichen merken wir uns. */
const signatureCache = new Map<string, number>();

/** Vorzeichen der Tonart: positiv = Kreuze, negativ = Bs. */
export function keySignature(key: KeyRef): number {
  const tonic = parsePitchClass(key.tonic).pc;
  const cacheKey = `${key.mode}:${tonic}`;
  const cached = signatureCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const signature =
    key.mode === 'major' ? Key.majorKey(tonic).alteration : Key.minorKey(tonic).alteration;
  signatureCache.set(cacheKey, signature);
  return signature;
}

/** Tonartname nach deutscher Konvention: Dur groß, Moll klein („Fis-Dur“, „es-Moll“). */
export function keyName(key: KeyRef, naming: NoteNaming = 'de'): string {
  const name = pitchClassLabel(key.tonic, naming);
  if (key.mode === 'major') return `${name}-Dur`;
  return `${name.charAt(0).toLowerCase()}${name.slice(1)}-Moll`;
}

/** Vorzeichenbeschreibung, z. B. „3 Kreuze“, „1 B“, „keine Vorzeichen“. */
export function signatureLabel(signature: number): string {
  if (signature === 0) return 'keine Vorzeichen';
  const count = Math.abs(signature);
  if (signature > 0) return count === 1 ? '1 Kreuz' : `${String(count)} Kreuze`;
  return `${String(count)} B`;
}

const MAJOR_TONICS = [
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
  'F',
  'Bb',
  'Eb',
  'Ab',
  'Db',
  'Gb',
  'Cb',
];
const MINOR_TONICS = [
  'A',
  'E',
  'B',
  'F#',
  'C#',
  'G#',
  'D#',
  'A#',
  'D',
  'G',
  'C',
  'F',
  'Bb',
  'Eb',
  'Ab',
];

/** Alle Tonarten mit höchstens `maxAccidentals` Vorzeichen, nach Quintenzirkel sortiert. */
export function keysUpTo(maxAccidentals: number, mode: Mode): KeyRef[] {
  const tonics = mode === 'major' ? MAJOR_TONICS : MINOR_TONICS;
  return tonics
    .map((tonic) => ({ tonic, mode }))
    .filter((k) => Math.abs(keySignature(k)) <= maxAccidentals)
    .sort((a, b) => keySignature(a) - keySignature(b));
}

/** Tonleiter-Tonklassen der Tonart. Moll: natürlich, harmonisch oder melodisch. */
export function keyScale(
  key: KeyRef,
  minorVariant: 'natural' | 'harmonic' | 'melodic' = 'natural',
): PitchClass[] {
  let id: ScaleId = 'dur';
  if (key.mode === 'minor') {
    id =
      minorVariant === 'harmonic'
        ? 'mollHarmonisch'
        : minorVariant === 'melodic'
          ? 'mollMelodisch'
          : 'moll';
  }
  return scalePitchClasses(key.tonic, id);
}

export function relativeKey(key: KeyRef): KeyRef {
  const tonic = parsePitchClass(key.tonic).pc;
  return key.mode === 'major'
    ? { tonic: pitchClassOf(transpose(withOctave(tonic, 4), '-3m')), mode: 'minor' }
    : { tonic: pitchClassOf(transpose(withOctave(tonic, 4), '3m')), mode: 'major' };
}

export function parallelKey(key: KeyRef): KeyRef {
  return { tonic: parsePitchClass(key.tonic).pc, mode: key.mode === 'major' ? 'minor' : 'major' };
}

/** Tonklasse einer Stufe (1–7), optional alteriert (−1 = ♭, +1 = ♯). */
export function degreePitchClass(key: KeyRef, degree: number, alteration = 0): PitchClass {
  if (degree < 1 || degree > 7) throw new Error(`Stufe muss 1–7 sein: ${String(degree)}`);
  const scale = keyScale(key);
  const pc = scale[degree - 1];
  if (pc === undefined) throw new Error('Tonleiter unvollständig');
  if (alteration === 0) return pc;
  const shifted = transpose(withOctave(pc, 4), alteration > 0 ? '1A' : '-1A');
  const result = pitchClassOf(shifted);
  return Math.abs(alteration) === 2
    ? pitchClassOf(transpose(withOctave(result, 4), alteration > 0 ? '1A' : '-1A'))
    : result;
}

export interface DiatonicChord {
  degree: number;
  root: PitchClass;
  type: ChordTypeId;
}

const MAJOR_TRIADS: readonly ChordTypeId[] = ['dur', 'moll', 'moll', 'dur', 'dur', 'moll', 'verm'];
const MAJOR_SEVENTHS: readonly ChordTypeId[] = ['maj7', 'm7', 'm7', 'maj7', 'dom7', 'm7', 'm7b5'];
/** Moll mit harmonischer Dominante (V und vii°), sonst natürlich: i ii° III iv V VI vii°. */
const MINOR_TRIADS: readonly ChordTypeId[] = ['moll', 'verm', 'dur', 'moll', 'dur', 'dur', 'verm'];
const MINOR_SEVENTHS: readonly ChordTypeId[] = ['m7', 'm7b5', 'maj7', 'm7', 'dom7', 'maj7', 'dim7'];

/**
 * Leitereigene Akkorde. In Moll gilt die übliche Praxis: Dominante und Leittonakkord
 * aus harmonischem Moll, alle anderen aus natürlichem Moll.
 */
export function diatonicChords(key: KeyRef, sevenths = false): DiatonicChord[] {
  const types =
    key.mode === 'major'
      ? sevenths
        ? MAJOR_SEVENTHS
        : MAJOR_TRIADS
      : sevenths
        ? MINOR_SEVENTHS
        : MINOR_TRIADS;
  const natural = keyScale(key, 'natural');
  const harmonic = keyScale(key, 'harmonic');
  return types.map((type, index) => {
    const degree = index + 1;
    const useHarmonic = key.mode === 'minor' && (degree === 5 || degree === 7);
    const root = degree === 7 && useHarmonic ? harmonic[6] : natural[index];
    if (root === undefined) throw new Error('Tonleiter unvollständig');
    return { degree, root, type };
  });
}

export function diatonicChord(key: KeyRef, degree: number, sevenths = false): DiatonicChord {
  const chord = diatonicChords(key, sevenths)[degree - 1];
  if (!chord) throw new Error(`Stufe muss 1–7 sein: ${String(degree)}`);
  return chord;
}
