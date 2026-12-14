import { describe, expect, it } from 'vitest';
import { createRng, randomSeed } from './rng';

describe('mulberry32', () => {
  it('ist reproduzierbar', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
    expect(createRng(43).next()).not.toBe(seqA[0]);
  });

  it('bleibt in den Grenzen und ist grob gleichverteilt', () => {
    const rng = createRng(1);
    const counts = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 60000; i++) {
      const v = rng.int(0, 5);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(5);
      counts[v] = (counts[v] ?? 0) + 1;
    }
    for (const c of counts) expect(Math.abs(c - 10000)).toBeLessThan(500);
    expect(() => rng.int(3, 2)).toThrow();
  });

  it('wählt, gewichtet, mischt und gabelt', () => {
    const rng = createRng(7);
    expect(['a', 'b']).toContain(rng.pick(['a', 'b']));
    expect(() => rng.pick([])).toThrow();
    let heavy = 0;
    for (let i = 0; i < 10000; i++) if (rng.weighted(['x', 'y'], [9, 1]) === 'x') heavy++;
    expect(heavy).toBeGreaterThan(8700);
    expect(heavy).toBeLessThan(9300);
    expect(rng.weighted(['only'], [0.0001])).toBe('only');
    expect(() => rng.weighted(['a'], [0])).toThrow();
    expect(() => rng.weighted(['a'], [1, 2])).toThrow();

    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const shuffled = rng.shuffle(items);
    expect([...shuffled].sort((x, y) => x - y)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    const f1 = createRng(5).fork();
    const f2 = createRng(5).fork();
    expect(f1.next()).toBe(f2.next());
    expect(typeof rng.chance(0.5)).toBe('boolean');
    expect(randomSeed()).toBeGreaterThanOrEqual(0);
  });
});
