import { describe, expect, it } from 'vitest';
import type { NoteName } from '@/theory/pitch';
import { barMinWidth, layoutLines } from './layout';

const base = { usable: 500, firstExtra: 100, lineStart: 50 };

describe('layoutLines', () => {
  it('ohne Phrase: so viele Takte je Zeile wie passen', () => {
    expect(layoutLines([120, 120, 120, 120, 120], base)).toEqual([
      [0, 1, 2],
      [3, 4],
    ]);
    // Ein zu breiter Takt steht allein, statt zu verschwinden.
    expect(layoutLines([700, 100], base)).toEqual([[0], [1]]);
  });

  it('mit Phrase: ganze Phrasen je Zeile, sonst halbiert (2 + 2 statt 3 + 1)', () => {
    const eight = Array.from({ length: 8 }, () => 100);
    expect(layoutLines(eight, { ...base, phrase: 4 })).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ]);
    const wide = Array.from({ length: 8 }, () => 130);
    expect(layoutLines(wide, { ...base, phrase: 4 })).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);
    // Etwas zu breit: wird leicht gestaucht statt umbrochen.
    const tight = Array.from({ length: 4 }, () => 108);
    expect(layoutLines(tight, { ...base, phrase: 4 })).toEqual([[0, 1, 2, 3]]);
  });

  it('der Auftakt gehört zur ersten Phrase', () => {
    const bars = [40, 100, 100, 100, 100, 100, 100, 100, 100];
    expect(layoutLines(bars, { ...base, phrase: 4, lead: 1 })).toEqual([
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it('Mindestbreite wächst mit Noten, Punkten und Vorzeichen', () => {
    const note = (value: 1 | 2 | 4 | 8 | 16, names: NoteName[] = ['C4'], dots: 0 | 1 = 0) => ({
      pitches: [60],
      names,
      value,
      dots,
      rest: false,
      tie: false,
      tuplet: null,
      tupletGroup: null,
      beam: null,
    });
    expect(barMinWidth({ notes: [note(1)] })).toBe(70);
    const eighths = barMinWidth({ notes: Array.from({ length: 8 }, () => note(8)) });
    expect(eighths).toBe(8 * 21 + 24);
    expect(barMinWidth({ notes: [...Array.from({ length: 8 }, () => note(8, ['F#4']))] })).toBe(
      eighths + 8 * 9,
    );
    expect(barMinWidth({ notes: [note(4, ['C4'], 1), note(8), note(2)] })).toBe(
      27 + 6 + 21 + 27 + 24,
    );
  });
});
