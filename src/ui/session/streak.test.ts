import { describe, expect, it } from 'vitest';
import { STREAK_MIN, streakPraise } from './streak';

describe('Serien-Lob', () => {
  it('lobt nur an den Meilensteinen', () => {
    expect(STREAK_MIN).toBe(3);
    const praised = Array.from({ length: 41 }, (_, i) => i).filter((n) => streakPraise(n));
    expect(praised).toEqual([5, 10, 20, 30, 40]);
    expect(streakPraise(5)).toBe('Du bist im Flow!');
    expect(streakPraise(10)).toBe('Zehn am Stück – stark!');
    expect(streakPraise(30)).toBe('Unaufhaltsam!');
  });
});
