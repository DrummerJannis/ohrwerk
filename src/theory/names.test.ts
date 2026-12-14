import { describe, expect, it } from 'vitest';
import { germanPitchClass, noteLabel, pitchClassLabel } from './names';

describe('deutsche Tonnamen', () => {
  it.each([
    ['C', 'C'],
    ['C#', 'Cis'],
    ['Db', 'Des'],
    ['D#', 'Dis'],
    ['Eb', 'Es'],
    ['E#', 'Eis'],
    ['Fb', 'Fes'],
    ['F#', 'Fis'],
    ['Gb', 'Ges'],
    ['G#', 'Gis'],
    ['Ab', 'As'],
    ['A#', 'Ais'],
    ['B', 'H'],
    ['Bb', 'B'],
    ['B#', 'His'],
    ['Cb', 'Ces'],
    ['C##', 'Cisis'],
    ['Ebb', 'Eses'],
    ['Abb', 'Ases'],
    ['Bbb', 'Heses'],
    ['B##', 'Hisis'],
    ['Dbb', 'Deses'],
  ])('%s heißt %s', (pc, expected) => {
    expect(pitchClassLabel(pc, 'de')).toBe(expected);
  });

  it('kennt H und B direkt', () => {
    expect(germanPitchClass('B', 0)).toBe('H');
    expect(germanPitchClass('B', -1)).toBe('B');
  });
});

describe('internationale Namen und Solmisation', () => {
  it('nutzt Vorzeichen-Symbole', () => {
    expect(pitchClassLabel('F#', 'intl')).toBe('F♯');
    expect(pitchClassLabel('Bb', 'intl')).toBe('B♭');
    expect(pitchClassLabel('Ebb', 'intl')).toBe('E𝄫');
    expect(pitchClassLabel('F##', 'intl')).toBe('F𝄪');
  });

  it('nutzt feste Silben', () => {
    expect(pitchClassLabel('C', 'solfege')).toBe('Do');
    expect(pitchClassLabel('Bb', 'solfege')).toBe('Si♭');
    expect(pitchClassLabel('G#', 'solfege')).toBe('Sol♯');
  });
});

describe('Oktavschreibweise', () => {
  const de = { naming: 'de', octaves: 'helmholtz' } as const;

  it.each([
    ['C1', 'C₁'],
    ['A0', 'A₂'],
    ['C2', 'C'],
    ['Bb2', 'B'],
    ['B2', 'H'],
    ['C3', 'c'],
    ['F#3', 'fis'],
    ['C4', 'c¹'],
    ['A4', 'a¹'],
    ['Bb4', 'b¹'],
    ['B4', 'h¹'],
    ['Eb5', 'es²'],
    ['C8', 'c⁵'],
  ])('%s → %s', (note, expected) => {
    expect(noteLabel(note, de)).toBe(expected);
  });

  it('schreibt wissenschaftlich mit deutschen oder internationalen Namen', () => {
    expect(noteLabel('F#4', { naming: 'de', octaves: 'scientific' })).toBe('Fis4');
    expect(noteLabel('Bb3', { naming: 'intl', octaves: 'scientific' })).toBe('B♭3');
    expect(noteLabel('B3', { naming: 'intl', octaves: 'helmholtz' })).toBe('b');
  });

  it('nutzt bei Solmisation immer Ziffern', () => {
    expect(noteLabel('C4', { naming: 'solfege', octaves: 'helmholtz' })).toBe('Do4');
  });
});
