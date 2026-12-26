import { describe, expect, it } from 'vitest';
import { REVEAL_GAP, revealBy } from './reveal';

describe('revealBy (D-161)', () => {
  // iPhone hochkant in Safari: 740 px sichtbar, Leiste 88 px, Abspielknopf 248 px unter dem Rand.
  const base = { viewport: 740, cover: 88, keepTop: 248, margin: 16 };

  it('bleibt still, wenn der Bereich schon über der Leiste steht', () => {
    expect(revealBy({ ...base, bottom: 600 })).toBe(0);
    expect(revealBy({ ...base, bottom: 740 - 88 - REVEAL_GAP })).toBe(0);
  });

  it('rollt genau so weit, dass der Bereich mit Abstand über der Leiste steht', () => {
    expect(revealBy({ ...base, bottom: 794 })).toBe(794 - (740 - 88) + REVEAL_GAP);
  });

  it('rollt nie so weit, dass die wichtige Oberkante aus dem Bild rückt', () => {
    expect(revealBy({ ...base, bottom: 1300 })).toBe(248 - 16);
  });

  it('rollt nie nach oben, auch wenn die Oberkante schon am Rand steht', () => {
    expect(revealBy({ ...base, bottom: 1300, keepTop: 10 })).toBe(0);
  });
});
