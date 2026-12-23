import { describe, expect, it } from 'vitest';
import { exerciseIds } from '@/exercises/registry';
import { exercisesWithTips, hearingTips } from './hearing-tips';

describe('hearingTips', () => {
  it('hat für jede Übungsart mindestens einen Tipp', () => {
    for (const id of exerciseIds()) {
      const tips = hearingTips(id);
      expect(tips.length, id).toBeGreaterThan(0);
      for (const tip of tips) expect(tip.trim().length, id).toBeGreaterThan(20);
    }
  });

  it('kennt nur Übungsarten, die es gibt', () => {
    const known = new Set<string>(exerciseIds());
    for (const id of exercisesWithTips()) expect(known.has(id), id).toBe(true);
  });

  it('gibt bei zusammenklingenden Intervallen eigene Tipps', () => {
    expect(hearingTips('interval.identify', true)).not.toEqual(hearingTips('interval.identify'));
    expect(hearingTips('chord.quality', true)).toEqual(hearingTips('chord.quality'));
  });

  it('wiederholt keinen Tipp innerhalb einer Übungsart', () => {
    for (const id of exerciseIds()) {
      const tips = hearingTips(id);
      expect(new Set(tips).size, id).toBe(tips.length);
    }
  });
});
