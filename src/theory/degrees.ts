import { Interval } from 'tonal';
import { chromaOf, parsePitchClass, type PitchClass } from './pitch';
import { keyScale, type KeyRef } from './keys';

/** Einfaches Intervall vom Grundton der Tonart aufwärts zur Tonklasse, z. B. '3m'. */
export function intervalFromTonic(key: KeyRef, pc: PitchClass): string {
  const tonic = parsePitchClass(key.tonic).pc;
  const target = parsePitchClass(pc).pc;
  const dist = Interval.distance(tonic, target);
  if (!dist) throw new Error(`Kein Intervall zwischen ${tonic} und ${target}`);
  return Interval.simplify(dist);
}

export interface ScaleDegree {
  /** Stufe 1–7. */
  degree: number;
  /** Abweichung von der Bezugsleiter in Halbtönen (−2 … +2). */
  alteration: number;
}

/**
 * Stufe einer Tonklasse. Bezug ist Dur (für Stufenzahlen wie ♭3, ♯4),
 * mit `relativeToKey` die leitereigene Tonleiter (natürliches Moll in Moll).
 */
export function scaleDegreeOf(key: KeyRef, pc: PitchClass, relativeToKey = false): ScaleDegree {
  const iv = Interval.get(intervalFromTonic(key, pc));
  const degree = ((Math.abs(iv.num) - 1) % 7) + 1;
  const reference = relativeToKey ? keyScale(key) : keyScale({ tonic: key.tonic, mode: 'major' });
  const expected = reference[degree - 1];
  if (expected === undefined) throw new Error('Tonleiter unvollständig');
  let alteration = (chromaOf(pc) - chromaOf(expected) + 12) % 12;
  if (alteration > 6) alteration -= 12;
  return { degree, alteration };
}

const ALTERATION_SIGN: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

/** Stufenzahl relativ zu Dur, z. B. '1', '♭3', '♯4'. */
export function degreeLabel(key: KeyRef, pc: PitchClass): string {
  const { degree, alteration } = scaleDegreeOf(key, pc);
  return `${ALTERATION_SIGN[alteration] ?? ''}${String(degree)}`;
}
