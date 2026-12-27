import { describe, expect, it } from 'vitest';
import {
  CHORD_TYPES,
  chordLongName,
  chordNotes,
  chordPitchClasses,
  chordSpan,
  chordSymbol,
  chordType,
  inversionFigure,
  inversionName,
  invert,
} from './chords';
import { midiOf } from './pitch';

describe('Akkordtypen', () => {
  it('haben eindeutige Kennungen und aufsteigende Intervalle', () => {
    const ids = new Set(CHORD_TYPES.map((c) => c.id));
    expect(ids.size).toBe(CHORD_TYPES.length);
    for (const t of CHORD_TYPES) {
      const midis = chordNotes('C4', t.id).map(midiOf);
      const sorted = [...midis].sort((a, b) => a - b);
      expect(midis).toEqual(sorted);
      expect(new Set(midis).size).toBe(midis.length);
    }
  });

  it('decken alle Symbole aus der Spezifikation ab', () => {
    const symbols = CHORD_TYPES.map((t) => chordSymbol('C', t.id, 'intl'));
    for (const s of [
      'C',
      'Cm',
      'C°',
      'C+',
      'Csus4',
      'Cmaj7',
      'C7',
      'Cm7',
      'Cm7♭5',
      'C°7',
      'CmMaj7',
      'C7sus4',
      'Cmaj7♯5',
      'C6',
      'Cm6',
      'Cadd9',
      'C9',
      'Cm9',
      'C11',
      'C13',
      'C7♭9',
      'C7♯9',
      'C7♯11',
      'C7♭13',
      'C7alt',
    ]) {
      expect(symbols).toContain(s);
    }
    expect(chordSymbol('C', 'm7b5', 'intl', { alt: true })).toBe('Cø');
  });
});

describe('Akkordtöne mit korrekter Schreibweise', () => {
  it.each([
    ['F#4', 'dur', ['F#4', 'A#4', 'C#5']],
    ['Eb4', 'moll', ['Eb4', 'Gb4', 'Bb4']],
    ['B3', 'verm', ['B3', 'D4', 'F4']],
    ['C4', 'uebm', ['C4', 'E4', 'G#4']],
    ['G3', 'dom7', ['G3', 'B3', 'D4', 'F4']],
    ['C#4', 'dim7', ['C#4', 'E4', 'G4', 'Bb4']],
    ['D4', 'm7b5', ['D4', 'F4', 'Ab4', 'C5']],
    ['Db4', 'maj7', ['Db4', 'F4', 'Ab4', 'C5']],
    ['G3', '7b9', ['G3', 'B3', 'D4', 'F4', 'Ab4']],
  ])('%s %s', (root, type, expected) => {
    expect(chordNotes(root, type as never)).toEqual(expected);
  });

  it('liefert Tonklassen', () => {
    expect(chordPitchClasses('Ab', 'dom7')).toEqual(['Ab', 'C', 'Eb', 'Gb']);
    expect(chordPitchClasses('E', 'maj7')).toEqual(['E', 'G#', 'B', 'D#']);
  });
});

describe('Umkehrungen', () => {
  it('kehrt um und benennt', () => {
    const c = chordNotes('C4', 'dur');
    expect(invert(c, 1)).toEqual(['E4', 'G4', 'C5']);
    expect(invert(c, 2)).toEqual(['G4', 'C5', 'E5']);
    expect(() => invert(c, 3)).toThrow();
    expect(inversionName(1, 3)).toBe('Sextakkord');
    expect(inversionName(2, 3)).toBe('Quartsextakkord');
    expect(inversionName(1, 4)).toBe('Quintsextakkord');
    expect(inversionName(3, 4)).toBe('Sekundakkord');
    expect(inversionFigure(2, 3)).toBe('6/4');
    expect(inversionFigure(2, 4)).toBe('4/3');
    expect(invert(chordNotes('G3', 'dom7'), 3)).toEqual(['F4', 'G4', 'B4', 'D5']);
    expect(chordSpan(invert(chordNotes('G3', 'dom7'), 3))).toBe(9);
  });
});

describe('Symbole und Namen', () => {
  it('nutzt deutsche Tonnamen', () => {
    expect(chordSymbol('F#', 'm7', 'de')).toBe('Fism7');
    expect(chordSymbol('Bb', 'dom7', 'de')).toBe('B7');
    expect(chordSymbol('B', 'dom7', 'de')).toBe('H7');
    expect(chordSymbol('C', 'dur', 'de', { bass: 'E' })).toBe('C/E');
    expect(chordSymbol('C', 'dur', 'de', { bass: 'C' })).toBe('C');
    expect(chordLongName('Eb', 'moll')).toBe('es-Moll');
    expect(chordLongName('F#', 'dur')).toBe('Fis-Dur');
    expect(chordLongName('G', 'dom7')).toBe('Dominantseptakkord auf G');
    expect(chordLongName('B', 'm7b5')).toBe('halbverminderter Septakkord auf H');
    expect(chordLongName('D', 'm7')).toBe('d-Moll-Septakkord');
    expect(chordLongName('A', 'mMaj7')).toBe('a-Moll mit großer Septime');
    expect(chordLongName('C', 'add9')).toBe('C-Dur mit None');
    expect(chordLongName('F', '6')).toBe('F-Dur mit Sexte');
    expect(chordLongName('B', 'verm')).toBe('verminderter Dreiklang auf H');
    expect(chordLongName('C', 'uebm')).toBe('übermäßiger Dreiklang auf C');
    expect(chordLongName('G', 'sus4')).toBe('G mit Quartvorhalt');
    expect(chordType('dim7').name).toBe('verminderter Septakkord');
  });
});
