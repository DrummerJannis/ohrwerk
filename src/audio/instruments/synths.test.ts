import { describe, expect, it } from 'vitest';
import { STAIRCASE_MAX_CENTS, THRESHOLD_BASE_LOW } from '@/learning/staircase';
import { midiToFrequency } from '@/theory/pitch';
import { SINE_PURE_FROM_HZ, sineSupport } from './synths';

describe('Sinus in der Tiefe (D-165)', () => {
  it('bleibt ab F3 rein und bekommt darunter wachsend Obertöne', () => {
    expect(sineSupport(440)).toBe(0);
    expect(sineSupport(SINE_PURE_FROM_HZ)).toBe(0);
    expect(sineSupport(SINE_PURE_FROM_HZ / 2)).toBeCloseTo(0.5, 9);
    expect(sineSupport(SINE_PURE_FROM_HZ / 4)).toBeCloseTo(1, 9);
    expect(sineSupport(20)).toBe(1);
    expect(sineSupport(0)).toBe(0);
    let previous = 0;
    for (let hz = 190; hz > 30; hz -= 5) {
      const support = sineSupport(hz);
      expect(support).toBeGreaterThanOrEqual(previous);
      previous = support;
    }
  });

  it('lässt die Hörschwelle rein: auch ihr tiefster Ton hat keine Obertöne', () => {
    const lowest = THRESHOLD_BASE_LOW - STAIRCASE_MAX_CENTS / 100;
    expect(sineSupport(midiToFrequency(lowest))).toBe(0);
  });
});
