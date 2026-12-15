import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import {
  alignTaps,
  alignWindow,
  median,
  quantize,
  tempoFromTaps,
  tendency,
  timingStats,
} from './timing';

const beats = (count: number, step = 0.5, start = 0) =>
  Array.from({ length: count }, (_, i) => start + i * step);

describe('Tipps zuordnen', () => {
  it('genaue Tipps treffen alles, Abweichung mit Vorzeichen', () => {
    const targets = beats(4);
    const taps = [0.01, 0.49, 1.02, 1.5];
    const a = alignTaps(targets, taps, 0.2);
    expect(a.missed).toEqual([]);
    expect(a.extra).toEqual([]);
    expect(a.pairs.map((p) => Math.round(p.offset * 1000))).toEqual([10, -10, 20, 0]);
  });

  it('fehlender Tipp: der Rest bleibt richtig zugeordnet', () => {
    const a = alignTaps(beats(4), [0, 0.5, 1.5], 0.2);
    expect(a.missed).toEqual([2]);
    expect(a.pairs.map((p) => p.targetIndex)).toEqual([0, 1, 3]);
  });

  it('doppelter Tipp und Tipp außerhalb des Fensters zählen als zu viel', () => {
    const a = alignTaps(beats(3), [0, 0.02, 0.5, 0.75, 1], 0.2);
    expect(a.pairs.map((p) => [p.targetIndex, p.tapIndex])).toEqual([
      [0, 0],
      [1, 2],
      [2, 4],
    ]);
    expect(a.extra).toEqual([1, 3]);
  });

  it('wählt den näheren von zwei Tipps', () => {
    const a = alignTaps([1], [0.85, 0.98], 0.2);
    expect(a.pairs).toHaveLength(1);
    expect(a.pairs[0]?.tapIndex).toBe(1);
    expect(a.extra).toEqual([0]);
  });

  it('keine Tipps oder keine Ziele', () => {
    expect(alignTaps(beats(2), [], 0.2)).toEqual({ pairs: [], missed: [0, 1], extra: [] });
    expect(alignTaps([], [0.3], 0.2)).toEqual({ pairs: [], missed: [], extra: [0] });
  });

  it('Eigenschaft: verrauschte, aber eindeutige Tipps werden alle gefunden (200 Seeds)', () => {
    for (let seed = 0; seed < 200; seed++) {
      const rng = createRng(seed);
      const targets = beats(16, 0.25);
      const window = alignWindow(targets);
      const taps = targets.map((t) => t + (rng.next() - 0.5) * window);
      const a = alignTaps(targets, taps, window);
      expect(a.pairs).toHaveLength(16);
      expect(a.pairs.every((p) => p.targetIndex === p.tapIndex)).toBe(true);
    }
  });

  it('Fenster: höchstens die Vorgabe, unter dem halben kürzesten Abstand', () => {
    expect(alignWindow(beats(4, 1))).toBe(0.2);
    expect(alignWindow([0, 0.1, 0.5])).toBeCloseTo(0.045);
    expect(alignWindow([0])).toBe(0.2);
  });
});

describe('Kennzahlen', () => {
  it('Mittel, Streuung, Median, größte Abweichung in ms', () => {
    const s = timingStats([-0.02, -0.01, 0, 0.01]);
    expect(s?.count).toBe(4);
    expect(s?.meanMs).toBeCloseTo(-5);
    expect(s?.sdMs).toBeCloseTo(Math.sqrt(125));
    expect(s?.medianMs).toBeCloseTo(-5);
    expect(s?.maxAbsMs).toBeCloseTo(20);
    expect(timingStats([])).toBeNull();
  });

  it('Tendenz: eilen, schleppen, ruhig', () => {
    expect(tendency(-25)).toBe('early');
    expect(tendency(18)).toBe('late');
    expect(tendency(-6)).toBe('steady');
  });

  it('Median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('Raster: nächster Punkt mit Rest', () => {
    expect(quantize(0.26, 0.25)).toEqual({ index: 1, error: expect.closeTo(0.01) as number });
    expect(quantize(1.1, 0.5, 0.2)).toEqual({ index: 2, error: expect.closeTo(-0.1) as number });
  });

  it('Tempo aus Tipps, robust gegen einen Wackler', () => {
    expect(tempoFromTaps(beats(8, 0.5))).toBeCloseTo(120);
    const shaky = beats(8, 0.6).map((t, i) => (i === 3 ? t + 0.05 : t));
    expect(tempoFromTaps(shaky)).toBeCloseTo(100, 0);
    expect(tempoFromTaps([0, 0.5, 1])).toBeNull();
  });
});
