import { describe, expect, it } from 'vitest';
import {
  alterPitchClass,
  isBlackKey,
  midiToNote,
  centsBetween,
  chromaOf,
  frequencyToMidi,
  midiOf,
  midiOrNull,
  midiToFrequency,
  nearestNote,
  noteAtOrAbove,
  parseNote,
  semitonesBetween,
  transpose,
} from './pitch';

describe('Tonhöhe', () => {
  it('liest Töne', () => {
    expect(parseNote('F#4')).toMatchObject({ letter: 'F', alt: 1, oct: 4, midi: 66, pc: 'F#' });
    expect(midiOf('C4')).toBe(60);
    expect(midiOf('B#3')).toBe(60);
    expect(midiOf('Cb4')).toBe(59);
    expect(chromaOf('Bbb')).toBe(9);
  });

  it('wirft bei Unsinn', () => {
    expect(() => parseNote('X4')).toThrow();
    expect(() => parseNote('C')).toThrow();
  });

  it('transponiert mit korrekter Schreibweise', () => {
    expect(transpose('C4', '4A')).toBe('F#4');
    expect(transpose('C4', '5d')).toBe('Gb4');
    expect(transpose('E4', '-3m')).toBe('C#4');
    expect(transpose('Bb3', '9M')).toBe('C5');
  });

  it('rechnet Frequenzen mit einstellbarem Kammerton', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(69, 415)).toBe(415);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);
    expect(midiToFrequency(69.5)).toBeCloseTo(440 * Math.pow(2, 1 / 24), 6);
    expect(frequencyToMidi(880)).toBeCloseTo(81, 10);
    expect(centsBetween(440, 880)).toBeCloseTo(1200, 10);
  });

  it('findet die nächste Lage einer Tonklasse', () => {
    expect(nearestNote('E', 60)).toBe('E4');
    expect(nearestNote('A', 60)).toBe('A3');
    expect(nearestNote('F#', 66)).toBe('F#4');
    expect(noteAtOrAbove('C', 61)).toBe('C5');
    expect(noteAtOrAbove('Eb', 63)).toBe('Eb4');
  });

  it('überspringt Lagen außerhalb von MIDI 0–127 (D-164)', () => {
    expect(midiOrNull('C4')).toBe(60);
    expect(midiOrNull('C-1')).toBe(0);
    expect(midiOrNull('Cb-1')).toBeNull();
    expect(midiOrNull('B#9')).toBeNull();
    expect(midiOrNull('C')).toBeNull();
    expect(midiOrNull('X4')).toBeNull();
    // Ces in der tiefsten Oktave läge unter MIDI 0: Früher brach das mit „Ungültiger Ton“ ab.
    expect(nearestNote('Cb', 13)).toBe('Cb0');
    expect(noteAtOrAbove('Cb', 5)).toBe('Cb0');
  });

  it('zählt Halbtöne über Oktaven hinweg', () => {
    expect(semitonesBetween('C3', 'D5')).toBe(26);
    expect(semitonesBetween('G4', 'G3')).toBe(-12);
  });

  it('benennt MIDI-Zahlen ohne Tonart', () => {
    expect(midiToNote(60)).toBe('C4');
    expect(midiToNote(61)).toBe('C#4');
    expect(midiToNote(63)).toBe('Eb4');
    expect(midiToNote(70)).toBe('Bb4');
    expect(midiToNote(70, 'sharps')).toBe('A#4');
    expect(midiToNote(66, 'flats')).toBe('Gb4');
    expect(midiToNote(21)).toBe('A0');
    expect(isBlackKey(61)).toBe(true);
    expect(isBlackKey(64)).toBe(false);
    expect(isBlackKey(-2)).toBe(true);
  });
});

describe('alterPitchClass', () => {
  it('ändert einen Ton auf demselben Buchstaben um einen Halbton', () => {
    expect(alterPitchClass('E', -1)).toBe('Eb');
    expect(alterPitchClass('G', 1)).toBe('G#');
    expect(alterPitchClass('F#', -1)).toBe('F');
    expect(alterPitchClass('Bb', 1)).toBe('B');
  });

  it('schreibt unübliche Töne einfach: F tiefer ist E, H höher ist C', () => {
    expect(alterPitchClass('F', -1)).toBe('E');
    expect(alterPitchClass('B', 1)).toBe('C');
    expect(alterPitchClass('C', -1)).toBe('B');
    expect(alterPitchClass('Eb', -1)).toBe('D');
  });
});
