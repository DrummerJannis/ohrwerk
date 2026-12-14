import { describe, expect, it } from 'vitest';
import { composite, contrastRatio, oklchToRgba, parseOklch, toHex } from './color';

describe('color', () => {
  it('rechnet Weiß und Schwarz korrekt um', () => {
    expect(toHex(oklchToRgba(1, 0, 0))).toBe('#ffffff');
    expect(toHex(oklchToRgba(0, 0, 0))).toBe('#000000');
  });

  it('trifft bekannte OKLCH-Werte', () => {
    // oklch(0.628 0.2577 29.23) ≈ #ff0000
    expect(toHex(oklchToRgba(0.628, 0.2577, 29.23))).toBe('#ff0000');
  });

  it('liefert für Schwarz auf Weiß den Kontrast 21:1', () => {
    expect(contrastRatio(parseOklch('oklch(1 0 0)'), parseOklch('oklch(0 0 0)'))).toBeCloseTo(
      21,
      5,
    );
  });

  it('parst Prozent und Alpha', () => {
    const c = parseOklch('oklch(50% 0 0 / 0.5)');
    expect(c.a).toBe(0.5);
    expect(toHex(c)).toBe(toHex(oklchToRgba(0.5, 0, 0)));
  });

  it('mischt transparente Farben über den Hintergrund', () => {
    const mixed = composite(parseOklch('oklch(1 0 0 / 0.5)'), parseOklch('oklch(0 0 0)'));
    expect(mixed.r).toBeCloseTo(0.5, 5);
  });

  it('wirft bei ungültiger Eingabe', () => {
    expect(() => parseOklch('#fff')).toThrow();
  });
});
