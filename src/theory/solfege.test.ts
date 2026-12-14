import { describe, expect, it } from 'vitest';
import { degreeLabel, scaleDegreeOf } from './degrees';
import { keyScale } from './keys';
import { DIATONIC_SYLLABLES, solfegeSyllable } from './solfege';

describe('Stufen', () => {
  it('benennt Stufen relativ zu Dur', () => {
    const c = { tonic: 'C', mode: 'major' } as const;
    expect(degreeLabel(c, 'Eb')).toBe('♭3');
    expect(degreeLabel(c, 'F#')).toBe('♯4');
    expect(degreeLabel(c, 'Gb')).toBe('♭5');
    expect(degreeLabel(c, 'B')).toBe('7');
    expect(degreeLabel({ tonic: 'E', mode: 'minor' }, 'G')).toBe('♭3');
    expect(scaleDegreeOf({ tonic: 'A', mode: 'minor' }, 'G#', true)).toEqual({
      degree: 7,
      alteration: 1,
    });
  });
});

describe('relative Solmisation', () => {
  it('singt Dur-Tonleitern in jeder Tonart gleich', () => {
    for (const tonic of ['C', 'F#', 'Db', 'B', 'Ab']) {
      const key = { tonic, mode: 'major' } as const;
      expect(keyScale(key).map((pc) => solfegeSyllable(key, pc))).toEqual([
        ...DIATONIC_SYLLABLES.major,
      ]);
    }
  });

  it('nutzt do-basiertes Moll als Standard', () => {
    const key = { tonic: 'C', mode: 'minor' } as const;
    expect(keyScale(key).map((pc) => solfegeSyllable(key, pc))).toEqual([
      ...DIATONIC_SYLLABLES.minorDo,
    ]);
    expect(solfegeSyllable(key, 'B')).toBe('ti');
  });

  it('kann la-basiertes Moll', () => {
    const key = { tonic: 'A', mode: 'minor' } as const;
    expect(keyScale(key).map((pc) => solfegeSyllable(key, pc, 'la'))).toEqual([
      ...DIATONIC_SYLLABLES.minorLa,
    ]);
    expect(solfegeSyllable(key, 'G#', 'la')).toBe('si');
  });

  it('kennt chromatische Silben auf- und abwärts', () => {
    const key = { tonic: 'D', mode: 'major' } as const;
    expect(solfegeSyllable(key, 'D#')).toBe('di');
    expect(solfegeSyllable(key, 'Eb')).toBe('ra');
    expect(solfegeSyllable(key, 'G#')).toBe('fi');
    expect(solfegeSyllable(key, 'Ab')).toBe('se');
    expect(solfegeSyllable(key, 'A#')).toBe('si');
    expect(solfegeSyllable(key, 'Bb')).toBe('le');
    expect(solfegeSyllable(key, 'C')).toBe('te');
    // verminderte Septime als seltene Schreibweise → nach Halbtönen
    expect(solfegeSyllable(key, 'Cb')).toBe('la');
  });
});
