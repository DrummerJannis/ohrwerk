import { describe, expect, it } from 'vitest';
import { keySignature } from './keys';
import { accidentalMarks, letterSteps, signatureAlterations, signatureKeyName } from './spelling';

describe('Vorzeichnung', () => {
  it('kennt Kreuze und Bs in der richtigen Reihenfolge', () => {
    expect(signatureAlterations(0)).toEqual({ C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 });
    expect(signatureAlterations(2)).toMatchObject({ F: 1, C: 1, G: 0 });
    expect(signatureAlterations(-3)).toMatchObject({ B: -1, E: -1, A: -1, D: 0 });
    expect(Object.values(signatureAlterations(7)).every((v) => v === 1)).toBe(true);
  });

  it('passt zu den Tonarten aus der Theorie', () => {
    for (let s = -7; s <= 7; s++) {
      const name = signatureKeyName(s);
      expect(keySignature({ tonic: name, mode: 'major' })).toBe(s);
    }
    expect(() => signatureKeyName(8)).toThrow();
  });
});

describe('Versetzungszeichen im Takt', () => {
  it('schreibt nur, was von der Vorzeichnung abweicht', () => {
    // D-Dur: Fis und Cis sind vorgezeichnet.
    expect(accidentalMarks([['F#4'], ['C#5'], ['G4']], 2)).toEqual([[null], [null], [null]]);
    expect(accidentalMarks([['F4']], 2)).toEqual([['n']]);
    expect(accidentalMarks([['G#4']], 2)).toEqual([['#']]);
  });

  it('ein Zeichen gilt bis zum Taktende, nur in derselben Oktave', () => {
    expect(accidentalMarks([['F#4'], ['F#4'], ['F#5'], ['F4']], 0)).toEqual([
      ['#'],
      [null],
      ['#'],
      ['n'],
    ]);
  });

  it('Doppelkreuz, Doppel-B und Akkorde', () => {
    expect(accidentalMarks([['F##4', 'A4', 'C#5']], 0)).toEqual([['##', null, '#']]);
    expect(accidentalMarks([['Bbb3']], -2)).toEqual([['bb']]);
    expect(accidentalMarks([['Eb4', 'G4', 'Bb4']], -3)).toEqual([[null, null, null]]);
  });
});

describe('Stammton-Abstand', () => {
  it('zählt Linien und Zwischenräume, unabhängig von Vorzeichen', () => {
    expect(letterSteps('C4', 'E4')).toBe(2);
    expect(letterSteps('C#4', 'Eb4')).toBe(2);
    expect(letterSteps('B3', 'C4')).toBe(1);
    expect(letterSteps('C4', 'C5')).toBe(7);
    expect(letterSteps('E4', 'D#4')).toBe(-1);
  });
});
