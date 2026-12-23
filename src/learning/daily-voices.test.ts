import { describe, expect, it } from 'vitest';
import { dailyVoices, VARIETY_STABLE_DAYS } from './daily-spec';

const SAFE = VARIETY_STABLE_DAYS;

describe('Klangfarben im Tagestraining', () => {
  it('bleibt bei der gewohnten Stimme, solange die Gruppe nicht sicher sitzt', () => {
    expect(dailyVoices('interval.identify', [3, 5, SAFE], 'piano')).toEqual(['piano']);
    expect(dailyVoices('interval.identify', [], 'piano')).toEqual(['piano']);
  });

  it('mischt bei sicheren Gruppen E-Piano und Orgel dazu, die gewohnte Stimme bleibt die Hälfte', () => {
    const voices = dailyVoices('chord.quality', [SAFE, SAFE + 10, SAFE, 2], 'piano');
    expect(voices).toEqual(['piano', 'piano', 'epiano', 'organ']);
    expect(voices.filter((v) => v === 'piano')).toHaveLength(voices.length / 2);
  });

  it('nimmt die gewohnte Stimme nicht doppelt als Abwechslung', () => {
    expect(dailyVoices('scale.identify', [SAFE, SAFE], 'organ')).toEqual(['organ', 'epiano']);
  });

  it('lässt Übungen, bei denen der Klang selbst zählt, unverändert', () => {
    for (const exercise of ['pitch.absolute', 'eng.eq', 'byEar.melody']) {
      expect(dailyVoices(exercise, [SAFE, SAFE, SAFE], 'piano')).toEqual(['piano']);
    }
  });
});
