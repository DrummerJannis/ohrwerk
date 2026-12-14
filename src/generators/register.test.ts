import { describe, expect, it } from 'vitest';
import { midiOf, pitchClassOf } from '@/theory';
import { intersectRanges, inRange, pickStart, placeNear, rangeCenter, rangeOf } from './register';
import { createRng } from './rng';

describe('Register', () => {
  it('schneidet Umfänge', () => {
    expect(intersectRanges(rangeOf('C3', 'C6'), rangeOf('G3', 'G6'))).toEqual({
      low: 55,
      high: 84,
    });
    expect(intersectRanges(rangeOf('C3', 'C4'), rangeOf('C5', 'C6'))).toBeNull();
    expect(inRange(60, rangeOf('C4', 'C5'))).toBe(true);
    expect(rangeCenter(rangeOf('C4', 'C5'))).toBe(66);
  });

  it('wählt Starttöne, die das ganze Gebilde im Umfang halten', () => {
    const range = rangeOf('E3', 'E5');
    for (let seed = 0; seed < 500; seed++) {
      const rng = createRng(seed);
      const note = pickStart(rng, range, { below: 3, above: 12 });
      expect(note).not.toBeNull();
      const m = midiOf(note ?? 'C4');
      expect(m - 3).toBeGreaterThanOrEqual(range.low);
      expect(m + 12).toBeLessThanOrEqual(range.high);
    }
    expect(pickStart(createRng(1), rangeOf('C4', 'D4'), { above: 12 })).toBeNull();
  });

  it('beachtet erlaubte Tonklassen und Schreibweise', () => {
    for (let seed = 0; seed < 200; seed++) {
      const note = pickStart(createRng(seed), rangeOf('C3', 'C5'), { above: 7 }, ['F#', 'Bb']);
      expect(['F#', 'Bb']).toContain(pitchClassOf(note ?? ''));
    }
    expect(pickStart(createRng(1), rangeOf('C4', 'C#4'), {}, ['E'])).toBeNull();
    expect(placeNear('G', 60)).toBe('G3');
  });
});
