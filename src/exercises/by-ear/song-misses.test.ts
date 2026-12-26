import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import {
  AGAIN_MAX,
  againLines,
  cleanMisses,
  mergeMisses,
  mixIn,
  pickAgain,
  sameLine,
  type SongMiss,
} from './song-misses';

const miss = (tool: SongMiss['tool'], section: number, at: number, note?: number): SongMiss => ({
  tool,
  section,
  at,
  ...(note !== undefined ? { note } : {}),
});

describe('Daneben kommt wieder (D-148)', () => {
  it('erkennt dieselbe Stelle am Werkzeug, am Abschnitt und bei den Stufen am Ton', () => {
    expect(sameLine(miss('rhythm', 2, 1), 'rhythm', { section: 2 })).toBe(true);
    expect(sameLine(miss('rhythm', 2, 1), 'tonic', { section: 2 })).toBe(false);
    expect(sameLine(miss('rhythm', 2, 1), 'rhythm', { section: 3 })).toBe(false);
    expect(sameLine(miss('degrees', 0, 1, 4), 'degrees', { section: 0, note: 4 })).toBe(true);
    expect(sameLine(miss('degrees', 0, 1, 4), 'degrees', { section: 0, note: 5 })).toBe(false);
    expect(sameLine(miss('degrees', 0, 1, 4), 'degrees', { section: 0 })).toBe(false);
  });

  it('nimmt die am längsten zurückliegenden Stellen eines Werkzeugs zuerst', () => {
    const records = [
      { songId: 'mary', misses: [miss('rhythm', 1, 30), miss('tonic', 0, 5)] },
      { songId: 'ode' },
      { songId: 'jakob', misses: [miss('rhythm', 3, 10), miss('rhythm', 0, 30)] },
      { songId: 'entchen', misses: [miss('degrees', 2, 7, 4)] },
    ];
    expect(againLines(records, 'rhythm')).toEqual([
      { songId: 'jakob', section: 3 },
      { songId: 'jakob', section: 0 },
      { songId: 'mary', section: 1 },
    ]);
    expect(againLines(records, 'degrees')).toEqual([{ songId: 'entchen', section: 2, note: 4 }]);
    expect(againLines(records, 'wrongNote')).toEqual([]);
  });

  it('wählt für eine Runde höchstens zwei Stellen, je Lied eine, und lässt Unpassendes aus', () => {
    const lines = [
      { songId: 'jakob', section: 3 },
      { songId: 'jakob', section: 0 },
      { songId: 'mary', section: 9 },
      { songId: 'mary', section: 1 },
      { songId: 'ode', section: 0 },
    ];
    expect(AGAIN_MAX).toBe(2);
    expect(pickAgain(lines, (l) => l.section < 5)).toEqual([
      { songId: 'jakob', section: 3 },
      { songId: 'mary', section: 1 },
    ]);
    expect(pickAgain(lines, () => false)).toEqual([]);
    expect(pickAgain(lines, () => true, 1)).toEqual([{ songId: 'jakob', section: 3 }]);
  });

  it('mischt wiederkehrende Stellen zwischen die neuen, ohne deren Reihenfolge zu ändern', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const mixed = mixIn(['a', 'b', 'c', 'd'], ['X', 'Y'], createRng(seed));
      expect(mixed).toHaveLength(6);
      expect(mixed.filter((x) => x === x.toLowerCase())).toEqual(['a', 'b', 'c', 'd']);
      expect(mixed.filter((x) => x !== x.toLowerCase()).sort()).toEqual(['X', 'Y']);
    }
    // Ohne wiederkehrende Stellen zieht der Zufall nichts.
    const rng = createRng(4);
    const before = createRng(4).next();
    expect(mixIn(['a'], [], rng)).toEqual(['a']);
    expect(rng.next()).toBe(before);
  });

  it('merkt sich die Tonart mit, ohne dass sie zur Stelle gehört', () => {
    const inG: SongMiss = { ...miss('tonic', 0, 1), key: 'G' };
    // In jeder Tonart dieselbe Stelle: Ein Treffer in D löst die Stelle aus G.
    expect(sameLine(inG, 'tonic', { section: 0, key: 'D' })).toBe(true);
    expect(againLines([{ songId: 'mary', misses: [inG, miss('tonic', 1, 2)] }], 'tonic')).toEqual([
      { songId: 'mary', section: 0, key: 'G' },
      { songId: 'mary', section: 1 },
    ]);
    // Aus dem Backup: Eine unlesbare Tonart fällt allein weg, die Stelle bleibt.
    expect(
      cleanMisses([
        { tool: 'tonic', section: 0, key: 'F#', at: 1 },
        { tool: 'tonic', section: 1, key: 'Bb', at: 1 },
        { tool: 'tonic', section: 2, key: 'H', at: 1 },
        { tool: 'tonic', section: 3, key: 7, at: 1 },
      ]),
    ).toEqual([
      { ...miss('tonic', 0, 1), key: 'F#' },
      { ...miss('tonic', 1, 1), key: 'Bb' },
      miss('tonic', 2, 1),
      miss('tonic', 3, 1),
    ]);
  });

  it('führt zwei Geräte zusammen und bereinigt Backups', () => {
    expect(
      mergeMisses(
        [miss('rhythm', 1, 10), miss('degrees', 0, 50, 3)],
        [miss('rhythm', 1, 30), miss('degrees', 0, 20, 5), miss('degrees', 0, 5, 3)],
      ),
    ).toEqual([miss('rhythm', 1, 30), miss('degrees', 0, 50, 3), miss('degrees', 0, 20, 5)]);
    expect(cleanMisses('alle')).toEqual([]);
    expect(
      cleanMisses([
        { tool: 'tonic', section: 0, at: 1, extra: true },
        { tool: 'tonic', section: 0, at: 3 },
        { tool: 'wrongNote', section: 2, note: 1.5, at: 1 },
        { tool: 'wrongNote', section: 2, at: Number.NaN },
        7,
      ]),
    ).toEqual([miss('tonic', 0, 3)]);
    // „Welches Lied?“ (D-153) merkt sich seine Stellen genauso.
    expect(cleanMisses([{ tool: 'which', section: 1, key: 'G', at: 4 }])).toEqual([
      { ...miss('which', 1, 4), key: 'G' },
    ]);
  });
});
