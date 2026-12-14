import { describe, expect, it } from 'vitest';
import { midiOf } from './pitch';
import {
  INTERVALS,
  SIMPLE_INTERVALS,
  describeInterval,
  intervalBetween,
  intervalBySemitones,
  intervalDef,
  intervalLabel,
  spellInterval,
} from './intervals';

describe('Intervall-Tabelle', () => {
  it('hat 25 Einträge mit passenden Halbtönen und Schreibweisen', () => {
    expect(INTERVALS).toHaveLength(25);
    expect(SIMPLE_INTERVALS).toHaveLength(13);
    INTERVALS.forEach((iv, index) => {
      expect(iv.semitones).toBe(index);
      for (const spelling of [iv.spelling, ...iv.altSpellings]) {
        const { high } = spellInterval('C4', iv.id, 'up', spelling);
        expect(midiOf(high) - 60).toBe(index);
      }
    });
  });

  it('liefert lange und kurze Namen', () => {
    expect(intervalLabel('k6', 'long')).toBe('kleine Sexte');
    expect(intervalLabel('k6', 'short')).toBe('k6');
    expect(intervalLabel('tt', 'short')).toBe('TT');
    expect(intervalLabel('g3', 'short')).toBe('gr3');
    expect(intervalLabel('r15', 'long')).toBe('Doppeloktave');
    expect(intervalBySemitones(13).id).toBe('k9');
    expect(() => intervalBySemitones(25)).toThrow();
    expect(() => intervalDef('x' as never)).toThrow();
  });
});

describe('Intervalle bilden', () => {
  it('bildet auf- und abwärts mit korrekter Schreibweise', () => {
    expect(spellInterval('E4', 'k3', 'up')).toMatchObject({ low: 'E4', high: 'G4' });
    expect(spellInterval('E4', 'k3', 'down')).toMatchObject({
      first: 'E4',
      second: 'C#4',
      low: 'C#4',
      high: 'E4',
    });
    expect(spellInterval('Bb3', 'g9', 'harmonic').high).toBe('C5');
    expect(spellInterval('F#4', 'g3', 'up').high).toBe('A#4');
    expect(spellInterval('Db4', 'g7', 'up').high).toBe('C5');
    expect(spellInterval('C4', 'tt', 'up', '5d').high).toBe('Gb4');
    expect(spellInterval('C4', 'tt', 'up').high).toBe('F#4');
  });

  it('überschreitet Oktaven korrekt', () => {
    expect(spellInterval('A3', 'k10', 'up').high).toBe('C5');
    expect(spellInterval('G4', 'r12', 'down').second).toBe('C3');
    expect(intervalBetween('C4', 'D5').id).toBe('g9');
    expect(intervalBetween('D5', 'C4').id).toBe('g9');
    expect(() => intervalBetween('C3', 'D5')).toThrow();
  });
});

describe('beliebige Intervalle benennen', () => {
  it.each([
    ['1P', 'Prime', 'r1'],
    ['2m', 'kleine Sekunde', 'k2'],
    ['2A', 'übermäßige Sekunde', 'üb2'],
    ['4A', 'übermäßige Quarte', 'üb4'],
    ['5d', 'verminderte Quinte', 'v5'],
    ['7d', 'verminderte Septime', 'v7'],
    ['8P', 'Oktave', 'r8'],
    ['-6m', 'kleine Sexte', 'k6'],
    ['9M', 'große None', 'gr9'],
    ['11A', 'übermäßige Undezime', 'üb11'],
    ['13m', 'kleine Tredezime', 'k13'],
    ['15P', 'Doppeloktave', 'r15'],
  ])('%s → %s', (spelling, long, short) => {
    const d = describeInterval(spelling);
    expect(d.long).toBe(long);
    expect(d.short).toBe(short);
  });

  it('wirft bei Unsinn', () => {
    expect(() => describeInterval('quatsch')).toThrow();
  });
});
