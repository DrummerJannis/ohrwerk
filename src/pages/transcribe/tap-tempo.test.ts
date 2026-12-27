import { describe, expect, it } from 'vitest';
import {
  addTap,
  originalBpm,
  readTaps,
  savedBpm,
  TAP_MIN,
  TAP_RESET_MS,
  TAP_WINDOW,
} from './tap-tempo';

/** Tipps in gleichem Abstand ab `start`. */
const even = (count: number, gap: number, start = 1000) =>
  Array.from({ length: count }, (_, i) => start + i * gap);

const tapAll = (times: readonly number[]) => times.reduce<number[]>((t, at) => addTap(t, at), []);

describe('Tempo mittippen (D-179)', () => {
  it('nennt ab vier Tipps die Schläge pro Minute', () => {
    expect(readTaps(even(TAP_MIN - 1, 500))).toBeNull();
    expect(readTaps(even(TAP_MIN, 500))).toEqual({ bpm: 120, steady: true });
    expect(readTaps(even(6, 625))?.bpm).toBe(96);
    expect(readTaps(even(5, 1000))?.bpm).toBe(60);
  });

  it('übersteht einen einzelnen Ausrutscher, meldet aber ungleichmäßiges Tippen', () => {
    const taps = [1000, 1500, 2000, 2580, 3000, 3500];
    expect(readTaps(taps)).toEqual({ bpm: 120, steady: false });
    expect(readTaps([1000, 1500, 2010, 2500, 3000])).toEqual({ bpm: 120, steady: true });
  });

  it('beginnt nach langer Pause von vorn und zählt nur die letzten acht Tipps', () => {
    const first = tapAll(even(5, 500));
    const after = addTap(first, (first.at(-1) ?? 0) + TAP_RESET_MS + 1);
    expect(after).toHaveLength(1);
    expect(tapAll(even(20, 400))).toHaveLength(TAP_WINDOW);
    // Langsamer werden: Das Tempo folgt, weil alte Tipps herausfallen.
    const slower = tapAll([...even(8, 400), ...even(8, 600, 1000 + 8 * 400)]);
    expect(readTaps(slower)?.bpm).toBe(100);
    // Zeit läuft rückwärts (neue Uhr): neu anfangen.
    expect(addTap([1000, 1500], 900)).toEqual([900]);
  });

  it('lässt unmögliche Tempi weg', () => {
    expect(readTaps(even(5, 150))).toBeNull();
    expect(readTaps(even(5, 2100))).toBeNull();
  });

  it('rechnet auf das Original zurück und prüft gespeicherte Werte', () => {
    expect(originalBpm(72, 0.75)).toBe(96);
    expect(originalBpm(120, 1)).toBe(120);
    expect(originalBpm(61, 0.5)).toBe(122);
    expect(savedBpm(96)).toBe(96);
    expect(savedBpm(480)).toBe(480);
    expect(savedBpm(96.5)).toBeNull();
    expect(savedBpm(10)).toBeNull();
    expect(savedBpm('96')).toBeNull();
    expect(savedBpm(undefined)).toBeNull();
  });
});
