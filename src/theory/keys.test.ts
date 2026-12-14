import { describe, expect, it } from 'vitest';
import {
  degreePitchClass,
  diatonicChord,
  diatonicChords,
  keyName,
  keyScale,
  keySignature,
  keysUpTo,
  parallelKey,
  relativeKey,
  signatureLabel,
} from './keys';

describe('Tonarten', () => {
  it('kennt Vorzeichen', () => {
    expect(keySignature({ tonic: 'C', mode: 'major' })).toBe(0);
    expect(keySignature({ tonic: 'F#', mode: 'major' })).toBe(6);
    expect(keySignature({ tonic: 'Gb', mode: 'major' })).toBe(-6);
    expect(keySignature({ tonic: 'C', mode: 'minor' })).toBe(-3);
    expect(keySignature({ tonic: 'G#', mode: 'minor' })).toBe(5);
    expect(signatureLabel(1)).toBe('1 Kreuz');
    expect(signatureLabel(-4)).toBe('4 B');
    expect(signatureLabel(0)).toBe('keine Vorzeichen');
  });

  it('benennt Tonarten deutsch', () => {
    expect(keyName({ tonic: 'F#', mode: 'major' })).toBe('Fis-Dur');
    expect(keyName({ tonic: 'Eb', mode: 'minor' })).toBe('es-Moll');
    expect(keyName({ tonic: 'Bb', mode: 'major' })).toBe('B-Dur');
    expect(keyName({ tonic: 'B', mode: 'minor' })).toBe('h-Moll');
    expect(keyName({ tonic: 'Bb', mode: 'major' }, 'intl')).toBe('B♭-Dur');
  });

  it('filtert nach Vorzeichenzahl', () => {
    const upTo2 = keysUpTo(2, 'major').map((k) => k.tonic);
    expect(upTo2).toEqual(['Bb', 'F', 'C', 'G', 'D']);
    expect(keysUpTo(6, 'major')).toHaveLength(13);
    expect(keysUpTo(7, 'minor')).toHaveLength(15);
  });

  it('kennt Paralleltonarten und Varianten', () => {
    expect(relativeKey({ tonic: 'Eb', mode: 'major' })).toEqual({ tonic: 'C', mode: 'minor' });
    expect(relativeKey({ tonic: 'F#', mode: 'minor' })).toEqual({ tonic: 'A', mode: 'major' });
    expect(parallelKey({ tonic: 'D', mode: 'major' })).toEqual({ tonic: 'D', mode: 'minor' });
  });

  it('liefert Tonleiter und Stufen', () => {
    expect(keyScale({ tonic: 'A', mode: 'minor' }, 'harmonic')).toContain('G#');
    expect(degreePitchClass({ tonic: 'D', mode: 'major' }, 7)).toBe('C#');
    expect(degreePitchClass({ tonic: 'C', mode: 'major' }, 3, -1)).toBe('Eb');
    expect(degreePitchClass({ tonic: 'C', mode: 'major' }, 4, 1)).toBe('F#');
    expect(() => degreePitchClass({ tonic: 'C', mode: 'major' }, 8)).toThrow();
  });

  it('bildet leitereigene Akkorde', () => {
    expect(diatonicChords({ tonic: 'C', mode: 'major' }).map((c) => `${c.root}:${c.type}`)).toEqual(
      ['C:dur', 'D:moll', 'E:moll', 'F:dur', 'G:dur', 'A:moll', 'B:verm'],
    );
    expect(diatonicChords({ tonic: 'C', mode: 'minor' }).map((c) => `${c.root}:${c.type}`)).toEqual(
      ['C:moll', 'D:verm', 'Eb:dur', 'F:moll', 'G:dur', 'Ab:dur', 'B:verm'],
    );
    expect(diatonicChord({ tonic: 'A', mode: 'minor' }, 7, true)).toEqual({
      degree: 7,
      root: 'G#',
      type: 'dim7',
    });
    expect(diatonicChord({ tonic: 'F', mode: 'major' }, 5, true)).toEqual({
      degree: 5,
      root: 'C',
      type: 'dom7',
    });
  });
});
