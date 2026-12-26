import { describe, expect, it } from 'vitest';
import { fitCore, melodyCore, whiteAbove, whiteBelow } from './keyboard-core';

describe('Kernbereich der Klaviatur (D-158)', () => {
  it('rundet auf weiße Tasten', () => {
    expect(whiteBelow(60)).toBe(60);
    expect(whiteBelow(61)).toBe(60);
    expect(whiteBelow(66)).toBe(65);
    expect(whiteAbove(64)).toBe(64);
    expect(whiteAbove(61)).toBe(62);
    expect(whiteAbove(70)).toBe(71);
  });

  it('umfasst die Melodie und die Oktave über dem Grundton, ohne Luft', () => {
    // Innerhalb der Oktave: genau die Oktave, die Ränder verraten nichts.
    expect(melodyCore([60, 62, 64, 67], 60)).toEqual([60, 72]);
    // Darüber oder darunter: genau bis zum äußersten Ton.
    expect(melodyCore([55, 60, 64, 76], 60)).toEqual([55, 76]);
    // Untergrenze, etwa die Trennstelle zwischen den Händen.
    expect(melodyCore([50, 57, 62], 57, 53)).toEqual([53, 69]);
  });

  it('passt den Kernbereich an weiße Tasten und an die Klaviatur an', () => {
    expect(fitCore([61, 70], 48, 84)).toEqual([60, 71]);
    expect(fitCore([60, 72], 48, 84)).toEqual([60, 72]);
    // Nie über die Klaviatur hinaus.
    expect(fitCore([40, 100], 53, 81)).toEqual([53, 81]);
  });
});
