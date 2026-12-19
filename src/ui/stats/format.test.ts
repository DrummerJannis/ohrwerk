import { describe, expect, it } from 'vitest';
import { percent, percentDown } from './format';

describe('Prozentangaben', () => {
  it('rundet für Trefferquoten kaufmännisch', () => {
    expect(percent(0.996)).toBe('100 %');
    expect(percent(0.494)).toBe('49 %');
  });

  it('rundet neben einer Bestehensgrenze ab', () => {
    expect(percentDown(0.496)).toBe('49 %');
    expect(percentDown(0.5)).toBe('50 %');
    expect(percentDown(0.29 * 2)).toBe('58 %');
    expect(percentDown(1)).toBe('100 %');
  });
});
