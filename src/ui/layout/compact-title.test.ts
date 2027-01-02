import { describe, expect, it } from 'vitest';
import { stretchTitle, TITLE_STRETCH_MAX, titleStretch } from './compact-title';

describe('große Überschrift beim Herunterziehen (D-182)', () => {
  it('wächst erst deutlich, dann immer zögerlicher, nie über 110 %', () => {
    expect(titleStretch(0)).toBe(1);
    expect(titleStretch(-40)).toBe(1);
    expect(titleStretch(Number.NaN)).toBe(1);
    // In gleichen Schritten gezogen: Jeder Schritt bringt etwas, aber weniger als der vorige.
    const sizes = [0, 50, 100, 150, 200, 250, 300].map(titleStretch);
    const gains = sizes.slice(1).map((size, i) => size - (sizes[i] ?? 1));
    for (let i = 0; i < gains.length; i++) {
      expect(gains[i]).toBeGreaterThan(0);
      if (i > 0) expect(gains[i]).toBeLessThan(gains[i - 1] ?? 0);
    }
    expect(titleStretch(60)).toBeGreaterThan(1.02);
    expect(titleStretch(1e6)).toBeLessThanOrEqual(1 + TITLE_STRETCH_MAX);
  });

  it('setzt die Größe an der Überschrift und nimmt sie zurück', () => {
    const heading = document.createElement('h1');
    stretchTitle(heading, 120, true);
    expect(Number(heading.style.scale)).toBeCloseTo(titleStretch(120), 3);
    stretchTitle(heading, 0, true);
    expect(heading.style.scale).toBe('');
    // Ohne Leiste oben (Mac) oder mit reduzierter Bewegung bleibt sie, wie sie ist.
    stretchTitle(heading, 120, false);
    expect(heading.style.scale).toBe('');
  });
});
