import { describe, expect, it } from 'vitest';
import { keySignature } from './keys';
import { midiOf } from './pitch';
import {
  accidentalMarks,
  chordSpelling,
  keyFallback,
  keyPitchClasses,
  keySpeller,
  letterSteps,
  signatureAlterations,
  signatureKeyName,
  spellingOf,
  spellMidi,
} from './spelling';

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

describe('Töne nach Tonart und Akkord benennen (D-173)', () => {
  it('nimmt die passende Tonklasse, die Oktave folgt dem Buchstaben', () => {
    expect(spellMidi(68, ['G#'])).toBe('G#4');
    expect(spellMidi(68, ['Ab'])).toBe('Ab4');
    // His klingt wie c, Ces wie h: Die Oktavzahl richtet sich nach dem Buchstaben.
    expect(spellMidi(60, ['B#'])).toBe('B#3');
    expect(spellMidi(59, ['Cb'])).toBe('Cb4');
    expect(midiOf(spellMidi(60, ['B#']))).toBe(60);
    // Passt nichts, gilt die Ersatzschreibweise.
    expect(spellMidi(61, ['C', 'D'])).toBe('C#4');
    expect(spellMidi(61, ['C', 'D'], 'flats')).toBe('Db4');
    expect(spellMidi(70, [])).toBe('Bb4');
    expect(spellMidi(70, [], 'sharps')).toBe('A#4');
  });

  it('Tonarten: in Moll mit Leitton, leiterfremde Töne wie die Vorzeichen', () => {
    expect(keyPitchClasses({ tonic: 'A', mode: 'minor' })).toEqual(
      expect.arrayContaining(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'F#', 'G#']),
    );
    expect(keyFallback({ tonic: 'E', mode: 'major' })).toBe('sharps');
    expect(keyFallback({ tonic: 'Ab', mode: 'major' })).toBe('flats');
    expect(keyFallback({ tonic: 'C', mode: 'major' })).toBe('common');
    const aMinor = keySpeller({ tonic: 'A', mode: 'minor' });
    expect(aMinor(68)).toBe('G#4');
    expect(aMinor(67)).toBe('G4');
    expect(aMinor(70)).toBe('Bb4');
    const eMajor = keySpeller({ tonic: 'E', mode: 'major' });
    expect([63, 68].map(eMajor)).toEqual(['D#4', 'G#4']);
    expect(keySpeller({ tonic: 'Ab', mode: 'major' })(61)).toBe('Db4');
    expect(keySpeller({ tonic: 'C#', mode: 'minor' })(60)).toBe('B#3');
    expect(keySpeller({ tonic: 'F', mode: 'minor' })(64)).toBe('E4');
    // Was ausdrücklich vorgegeben ist (etwa Liedtöne), geht vor.
    expect(keySpeller({ tonic: 'C', mode: 'major' }, ['Ab'])(68)).toBe('Ab4');
    expect(keySpeller({ tonic: 'C', mode: 'major' }, ['G#'])(68)).toBe('G#4');
  });

  it('jeder Ton jeder Tonart bis sieben Vorzeichen behält seine Tonhöhe', () => {
    for (let s = -7; s <= 7; s++) {
      for (const mode of ['major', 'minor'] as const) {
        const major = signatureKeyName(s);
        const key = { tonic: major, mode };
        const spell = keySpeller(key);
        for (let midi = 36; midi <= 96; midi++) expect(midiOf(spell(midi))).toBe(midi);
      }
    }
  });

  it('Akkorde ohne Tonart: so wenige Vorzeichen wie möglich', () => {
    expect(chordSpelling(64, 'dur')).toEqual(['E', 'G#', 'B']);
    expect(chordSpelling(61, 'dur')).toEqual(['Db', 'F', 'Ab']);
    expect(chordSpelling(61, 'moll')).toEqual(['C#', 'E', 'G#']);
    expect(chordSpelling(68, 'dur')).toEqual(['Ab', 'C', 'Eb']);
    expect(chordSpelling(68, 'moll')).toEqual(['G#', 'B', 'D#']);
    expect(chordSpelling(70, 'moll')).toEqual(['Bb', 'Db', 'F']);
    expect(chordSpelling(59, 'dom7')).toEqual(['B', 'D#', 'F#', 'A']);
    // Gleichstand (Fis-Dur und Ges-Dur je drei Vorzeichen): die übliche Schreibweise.
    expect(chordSpelling(66, 'dur')).toEqual(['F#', 'A#', 'C#']);
  });

  it('Fremde Töne heißen in der Richtung der Tonmenge', () => {
    expect(spellingOf(['C#', 'E', 'G'])).toBe('sharps');
    expect(spellingOf(['Bb', 'Db', 'F'])).toBe('flats');
    expect(spellingOf(['C', 'E', 'G'])).toBe('common');
    expect(spellingOf(['D', 'F', 'A', 'Bb', 'C#'])).toBe('common');
    // gis neben cis – e – g, ges neben des – f – as, es neben c – e – g.
    expect(spellMidi(68, ['C#', 'E', 'G'], spellingOf(['C#', 'E', 'G']))).toBe('G#4');
    expect(spellMidi(66, ['Db', 'F', 'Ab'], spellingOf(['Db', 'F', 'Ab']))).toBe('Gb4');
    expect(spellMidi(63, ['C', 'E', 'G'], spellingOf(['C', 'E', 'G']))).toBe('Eb4');
  });
});
