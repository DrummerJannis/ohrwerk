import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { parseSingAbsoluteItem, singAbsolute, singAbsoluteItem } from './absolute';

describe('sing.absolute (D-128)', () => {
  it('Karten und Ziel im Stimmumfang', () => {
    expect(parseSingAbsoluteItem(singAbsoluteItem(9))).toBe(9);
    expect(parseSingAbsoluteItem('sabs:12')).toBeNull();
    expect(singAbsolute.allItems()).toHaveLength(12);
    const rng = createRng(3);
    const span = { low: 48, high: 62 };
    for (let i = 0; i < 100; i++) {
      const q = singAbsolute.generate(
        { items: singAbsolute.allItems(), voices: ['piano'], register: 'normal' },
        rng,
        { voiceRange: span },
      );
      expect(q.target % 12).toBe(q.pc);
      expect(q.target).toBeGreaterThanOrEqual(span.low);
      expect(q.target).toBeLessThanOrEqual(span.high);
    }
  });

  it('vorher erklingt nichts, jede Oktave zählt, ein Halbton daneben nicht', () => {
    const q = singAbsolute.example(singAbsoluteItem(9));
    expect(singAbsolute.playback(q).autoPlay).toBe(false);
    const sung = (midi: number) => ({
      notes: [{ start: 0.2, end: 1.2, midi }],
      tolerance: 50,
      octave: false,
    });
    expect(singAbsolute.evaluate(q, sung(q.target)).correct).toBe(true);
    expect(singAbsolute.evaluate(q, sung(q.target - 12)).correct).toBe(true);
    expect(singAbsolute.evaluate(q, sung(q.target + 1)).correct).toBe(false);
    expect(singAbsolute.evaluate(q, singAbsolute.solution(q)).correct).toBe(true);
  });
});
