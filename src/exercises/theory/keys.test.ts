import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { answerModeOf, type ExerciseConfig, type ItemKey } from '../types';
import { BLACK_PCS, keysItem, MAJOR_STEPS, theoryKeys } from './keys';

function config(items: ItemKey[]): ExerciseConfig {
  return { items, voices: ['piano'], register: 'normal' };
}

describe('theory.keys', () => {
  it('wählt die Antwortart je Frage', () => {
    const rng = createRng(1);
    const find = theoryKeys.generate(config([keysItem('find', 2)]), rng);
    const name = theoryKeys.generate(config([keysItem('name', 2)]), rng);
    expect(answerModeOf(theoryKeys, find)).toBe('keyboard');
    expect(answerModeOf(theoryKeys, name)).toBe('choice');
    expect(theoryKeys.playback(find).autoPlay).toBe(false);
  });

  it('Taste finden zählt in jeder Oktave, schwarze Tasten mal mit Kreuz, mal mit b', () => {
    const rng = createRng(2);
    const spellings = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const q = theoryKeys.generate(config(BLACK_PCS.map((pc) => keysItem('find', pc))), rng);
      spellings.add(q.spelling?.length === 2 ? q.spelling.charAt(1) : '');
      const target = q.target ?? 0;
      expect(theoryKeys.evaluate(q, target + 12).correct).toBe(true);
      expect(theoryKeys.evaluate(q, target + 1).correct).toBe(false);
    }
    expect(spellings).toEqual(new Set(['#', 'b']));
  });

  it('Halb- und Ganzton darüber: genau eine Taste ist richtig', () => {
    const q = theoryKeys.generate(config([keysItem('above', 'whole')]), createRng(3));
    const root = q.root ?? 0;
    expect(q.target).toBe(root + 2);
    expect(theoryKeys.evaluate(q, root + 2).correct).toBe(true);
    expect(theoryKeys.evaluate(q, root + 14).correct).toBe(false);
  });

  it('Stufen liegen auf der Durtonleiter der Tonart', () => {
    const rng = createRng(4);
    for (let i = 0; i < 100; i++) {
      const q = theoryKeys.generate(config([keysItem('degree', 3), keysItem('degree', 7)]), rng);
      const offset = (q.target ?? 0) - (q.root ?? 0);
      expect(offset).toBe(MAJOR_STEPS[(q.degree ?? 1) - 1]);
      expect(q.low).toBeLessThanOrEqual(q.root ?? 0);
      expect(q.high).toBeGreaterThanOrEqual(q.target ?? 0);
    }
  });

  it('Bauplan: Halbtöne zwischen Stufe 3–4 und 7–8, sonst Ganztöne', () => {
    for (let n = 1; n <= 7; n++) {
      const q = theoryKeys.generate(config([keysItem('plan', n)]), createRng(n));
      expect(q.answer).toBe(n === 3 || n === 7 ? 'half' : 'whole');
      expect(theoryKeys.choices(config([keysItem('plan', n)]), q)).toEqual(['half', 'whole']);
    }
  });

  it('Benennen bietet die Tasten der Einheit an und meldet Verwechslungen', () => {
    const items = [0, 2, 4].map((pc) => keysItem('name', pc));
    const q = theoryKeys.example(keysItem('name', 4));
    expect(theoryKeys.choices(config(items), q)).toEqual(['0', '2', '4']);
    expect(theoryKeys.evaluate(q, '2').confusion).toEqual({
      expected: 'keys:name:4',
      given: 'keys:name:2',
    });
  });
});
