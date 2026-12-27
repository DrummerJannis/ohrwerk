import { describe, expect, it } from 'vitest';
import { noteScore, rhythmScore } from '@/theory/notation';
import type { NoteName } from '@/theory/pitch';
import { barMinWidth, layoutLines, scoreFrame } from './layout';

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

describe('scoreFrame: Platz eines Notenbilds ohne VexFlow (D-162)', () => {
  const twoBars = rhythmScore({
    meter: '4/4',
    bars: [
      ['q', 'q', 'q', 'q'],
      ['h', 'h'],
    ],
  });

  it('Rhythmus: 84 px je Zeile, Noten: 120 px je Zeile und 10 px Rand oben und unten', () => {
    expect(scoreFrame(twoBars, 360).lines).toHaveLength(1);
    expect(scoreFrame(twoBars, 360).height).toBe(84);
    const treble = noteScore('treble', 60);
    expect(scoreFrame(treble, 360).height).toBe(140);
  });

  it('bricht schmal um und wächst je Zeile', () => {
    const eight = rhythmScore({
      meter: '4/4',
      bars: Array.from({ length: 8 }, () => ['88', '88', '88', '88']),
    });
    const frame = scoreFrame(eight, 360);
    expect(frame.lines.length).toBeGreaterThan(1);
    expect(frame.height).toBe(frame.lines.length * 84);
    expect(frame.lines.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('verkleinert: Höhe mal Faktor, Zeilen wie bei voller Breite', () => {
    const block = rhythmScore({ meter: '4/4', bars: [['w']] });
    expect(scoreFrame(block, 120, 0.72).height).toBeCloseTo(84 * 0.72);
    expect(scoreFrame(twoBars, 120, 0.72).height).toBeCloseTo(2 * 84 * 0.72);
    expect(scoreFrame(twoBars, 120, 0.72).lines).toEqual(scoreFrame(twoBars, 120 / 0.72).lines);
  });
});
