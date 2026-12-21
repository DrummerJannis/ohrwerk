import { describe, expect, it } from 'vitest';
import {
  cachedNodalPath,
  choiceModes,
  field,
  hash32,
  keyMode,
  MODES,
  meanAmplitude,
  nodalPath,
  pathMode,
  PLATE_RADIUS,
  scatter,
  settle,
  unitMode,
} from './chladni';

describe('Klangfiguren', () => {
  it('ordnet die Figuren von einfach nach reich', () => {
    const sums = MODES.map((mode) => mode.m + mode.n);
    expect(sums).toEqual([...sums].sort((a, b) => a - b));
    expect(MODES.every((mode) => mode.m < mode.n)).toBe(true);
    expect(pathMode(0)).toEqual(MODES[0]);
    expect(pathMode(MODES.length)).toEqual(MODES[0]);
    expect(pathMode(-3)).toEqual(MODES[0]);
  });

  it('verteilt die Figuren eines Kurspfads von einfach bis reich', () => {
    expect(unitMode(0, 34)).toEqual(MODES[0]);
    expect(unitMode(33, 34)).toEqual(MODES[27]);
    expect(unitMode(5, 6)).toEqual(MODES[5]);
    expect(unitMode(0, 1)).toEqual(MODES[0]);
    const order = Array.from({ length: 34 }, (_, i) => MODES.indexOf(unitMode(i, 34)));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('Minus-Muster haben die Diagonale als Knotenlinie', () => {
    const mode = { m: 1, n: 3, sign: -1 as const };
    for (const v of [-0.8, -0.2, 0.4, 0.9]) expect(field(mode, v, v)).toBeCloseTo(0, 12);
  });

  it('gibt jeder Antwort immer dieselbe Figur', () => {
    expect(keyMode('P5')).toEqual(keyMode('P5'));
    expect(hash32('a')).not.toBe(hash32('b'));
    const distinct = new Set(
      ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'].map((k) =>
        JSON.stringify(keyMode(k)),
      ),
    );
    expect(distinct.size).toBeGreaterThan(3);
  });

  it('gibt den Antworten einer Frage verschiedene Figuren, unabhängig von der Reihenfolge', () => {
    const values = ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'];
    const modes = choiceModes(values);
    expect(new Set([...modes.values()].map((m) => JSON.stringify(m))).size).toBe(12);
    const reversed = choiceModes([...values].reverse());
    for (const v of values) expect(reversed.get(v)).toEqual(modes.get(v));
    const two = choiceModes(['P5', 'P8']);
    expect(two.get('P5')).not.toEqual(two.get('P8'));
  });

  it('verstreut Sand nur auf der Platte', () => {
    const points = scatter(500, 7);
    expect(points).toHaveLength(1000);
    for (let i = 0; i < 500; i++) {
      expect(Math.hypot(points[i * 2] ?? 9, points[i * 2 + 1] ?? 9)).toBeLessThanOrEqual(
        PLATE_RADIUS,
      );
    }
    expect(scatter(10, 3)).toEqual(scatter(10, 3));
  });

  it('lässt den Sand auf die Knotenlinien wandern', () => {
    const mode = { m: 2, n: 5, sign: 1 as const };
    const start = scatter(600, 11);
    const end = settle(mode, start, 5);
    expect(end).toHaveLength(start.length);
    expect(meanAmplitude(mode, end)).toBeLessThan(meanAmplitude(mode, start) / 4);
    for (let i = 0; i < 600; i++) {
      expect(Math.hypot(end[i * 2] ?? 9, end[i * 2 + 1] ?? 9)).toBeLessThanOrEqual(PLATE_RADIUS);
    }
  });

  it('zeichnet Knotenlinien als zusammenhängende Linienzüge innerhalb der Platte', () => {
    const path = nodalPath({ m: 1, n: 2, sign: -1 }, 30);
    expect(path.startsWith('M')).toBe(true);
    const coords = [...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    expect(coords.length).toBeGreaterThan(20);
    // Verbunden: deutlich weniger Teilstücke als Punkte.
    expect((path.match(/M/g) ?? []).length).toBeLessThan(coords.length / 4);
    for (const [x = 0, y = 0] of coords) {
      expect(Math.hypot(x - 50, y - 50)).toBeLessThanOrEqual(50 * PLATE_RADIUS + 3);
    }
    expect(cachedNodalPath({ m: 1, n: 2, sign: -1 }, 30)).toBe(path);
  });
});
