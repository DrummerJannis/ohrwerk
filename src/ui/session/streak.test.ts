import { describe, expect, it } from 'vitest';
import { praiseFor, STREAK_MIN, streakPraise } from './streak';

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

describe('Lob nach richtigen Antworten', () => {
  it('wechselt von Frage zu Frage und wiederholt sich nie direkt', () => {
    const words = Array.from({ length: 16 }, (_, pos) => praiseFor(pos, 0));
    for (let i = 1; i < words.length; i++) expect(words[i]).not.toBe(words[i - 1]);
    expect(new Set(words).size).toBe(8);
    expect(words.every((w) => w.endsWith('!'))).toBe(true);
  });

  it('wird ab drei in Folge kräftiger', () => {
    const calm = new Set(Array.from({ length: 8 }, (_, pos) => praiseFor(pos, 2)));
    const hot = new Set(Array.from({ length: 5 }, (_, pos) => praiseFor(pos, 3)));
    expect([...hot].some((w) => calm.has(w))).toBe(false);
    expect(hot.size).toBe(5);
  });

  it('bleibt bei derselben Position gleich (kein Zufall beim Neuzeichnen)', () => {
    expect(praiseFor(7, 1)).toBe(praiseFor(7, 1));
  });
});
