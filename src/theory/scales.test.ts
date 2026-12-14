import { describe, expect, it } from 'vitest';
import { midiOf } from './pitch';
import { SCALES, melodicMinorDescending, scaleDef, scaleNotes, scalePitchClasses } from './scales';

describe('Tonleitern', () => {
  it('sind eindeutig, aufsteigend und innerhalb einer Oktave', () => {
    expect(new Set(SCALES.map((s) => s.id)).size).toBe(SCALES.length);
    for (const s of SCALES) {
      const midis = scaleNotes('C4', s.id).map(midiOf);
      for (let i = 1; i < midis.length; i++) {
        expect(midis[i]).toBeGreaterThan(midis[i - 1] ?? Number.POSITIVE_INFINITY);
      }
      expect((midis.at(-1) ?? 0) - (midis[0] ?? 0)).toBe(12);
    }
  });

  it('haben die richtige Tonanzahl', () => {
    expect(scaleDef('pentaDur').intervals).toHaveLength(5);
    expect(scaleDef('blues').intervals).toHaveLength(6);
    expect(scaleDef('ganzton').intervals).toHaveLength(6);
    expect(scaleDef('htgt').intervals).toHaveLength(8);
    expect(scaleDef('chromatisch').intervals).toHaveLength(12);
  });

  it('schreibt Tonarten enharmonisch korrekt', () => {
    expect(scalePitchClasses('F#', 'dur')).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#']);
    expect(scalePitchClasses('Gb', 'dur')).toEqual(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F']);
    expect(scalePitchClasses('D#', 'mollHarmonisch')).toEqual([
      'D#',
      'E#',
      'F#',
      'G#',
      'A#',
      'B',
      'C##',
    ]);
    expect(scalePitchClasses('D', 'dorisch')).toEqual(['D', 'E', 'F', 'G', 'A', 'B', 'C']);
    expect(scalePitchClasses('E', 'phrygisch')).toEqual(['E', 'F', 'G', 'A', 'B', 'C', 'D']);
    expect(scalePitchClasses('F', 'lydisch')).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']);
    expect(scalePitchClasses('G', 'alteriert')).toEqual(['G', 'Ab', 'A#', 'B', 'C#', 'Eb', 'F']);
  });

  it('kennt melodisch Moll abwärts', () => {
    expect(melodicMinorDescending('A4')).toEqual(['A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4']);
  });
});
