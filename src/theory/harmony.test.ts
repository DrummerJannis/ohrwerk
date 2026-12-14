import { describe, expect, it } from 'vitest';
import { functionLabel, harmonyLabel, romanNumeral, sameChord } from './harmony';

const C = { tonic: 'C', mode: 'major' } as const;
const a = { tonic: 'A', mode: 'minor' } as const;

describe('Stufentheorie', () => {
  it.each([
    [C, 'C', 'dur', 0, 'I'],
    [C, 'D', 'moll', 1, 'ii⁶'],
    [C, 'G', 'dom7', 0, 'V⁷'],
    [C, 'G', 'dom7', 1, 'V⁶₅'],
    [C, 'G', 'dom7', 3, 'V²'],
    [C, 'C', 'dur', 2, 'I⁶₄'],
    [C, 'B', 'verm', 0, 'vii°'],
    [C, 'B', 'm7b5', 0, 'viiø⁷'],
    [C, 'Ab', 'dur', 0, '♭VI'],
    [C, 'Bb', 'dur', 0, '♭VII'],
    [C, 'F', 'maj7', 0, 'IVmaj⁷'],
    [a, 'A', 'moll', 0, 'i'],
    [a, 'E', 'dur', 0, 'V'],
    [a, 'G#', 'dim7', 0, 'vii°⁷'],
    [a, 'G', 'dur', 0, 'VII'],
    [a, 'F', 'dur', 0, 'VI'],
    [a, 'B', 'verm', 1, 'ii°⁶'],
  ] as const)('%o: %s %s (%i) → %s', (key, root, type, inversion, expected) => {
    expect(romanNumeral(key, { root, type, inversion })).toBe(expected);
  });
});

describe('Funktionstheorie', () => {
  it.each([
    [C, 'C', 'dur', 'T'],
    [C, 'F', 'dur', 'S'],
    [C, 'G', 'dur', 'D'],
    [C, 'G', 'dom7', 'D⁷'],
    [C, 'A', 'moll', 'Tp'],
    [C, 'D', 'moll', 'Sp'],
    [C, 'E', 'moll', 'Dp'],
    [C, 'D', 'dur', 'DD'],
    [C, 'D', 'dom7', 'DD⁷'],
    [C, 'A', 'dom7', '(D⁷)'],
    [C, 'E', 'dur', '(D)'],
    [C, 'F', 'moll', 's'],
    [C, 'Ab', 'dur', 'sP'],
    [C, 'Eb', 'dur', 'tP'],
    [C, 'Bb', 'dur', 'dP'],
    [C, 'Db', 'dur', 'sN'],
    [C, 'B', 'verm', 'Đ⁷'],
    [C, 'F', '6', 'S⁶'],
    [a, 'A', 'moll', 't'],
    [a, 'D', 'moll', 's'],
    [a, 'E', 'dur', 'D'],
    [a, 'E', 'moll', 'd'],
    [a, 'C', 'dur', 'tP'],
    [a, 'F', 'dur', 'sP'],
    [a, 'G', 'dur', 'dP'],
    [a, 'G#', 'dim7', 'Đ⁹'],
    [a, 'B', 'verm', 's⁶'],
    [a, 'B', 'dom7', 'DD⁷'],
    [a, 'Bb', 'dur', 'sN'],
  ] as const)('%o: %s %s → %s', (key, root, type, expected) => {
    expect(functionLabel(key, { root, type })).toBe(expected);
  });

  it('fällt bei unbekannten Klängen auf Stufen zurück', () => {
    expect(functionLabel(C, { root: 'F#', type: 'moll' })).toBeNull();
    expect(harmonyLabel(C, { root: 'F#', type: 'moll' }, 'functions')).toBe('♯iv');
    expect(harmonyLabel(C, { root: 'G', type: 'dom7' }, 'roman')).toBe('V⁷');
    expect(sameChord({ root: 'C', type: 'dur' }, { root: 'C', type: 'dur', inversion: 1 })).toBe(
      true,
    );
  });
});
