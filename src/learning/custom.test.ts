import { describe, expect, it } from 'vitest';
import type { CourseDef, UnitDef } from './courses/types';
import {
  customItemGroups,
  customParts,
  customProblem,
  customSessionSpec,
  customUnits,
  type CustomDraft,
} from './custom';

const booklet = { intro: ['x'], examples: [{ item: 'a1' }], tip: 'x' };

function unit(slug: string, extra: Partial<UnitDef> = {}): UnitDef {
  return {
    slug,
    title: slug,
    summary: slug,
    section: 1,
    exercise: 'ex',
    kind: 'standard',
    newItems: [],
    booklet,
    ...extra,
  };
}

const UNITS: UnitDef[] = [
  unit('u1', { newItems: ['a1', 'a2'] }),
  unit('u2', { newItems: ['a3'], params: { bars: 4 } }),
  unit('u3', { newItems: ['a2', 'a4'] }),
  unit('u4', { exercise: 'other', newItems: ['o1'] }),
  unit('u5', { kind: 'review', pool: [] }),
];
const COURSE: CourseDef = { id: 'kurs', title: 'Kurs', description: '', core: true, units: UNITS };

const DRAFT: CustomDraft = {
  name: 'Mix',
  units: ['kurs.u1'],
  excluded: [],
  questions: 20,
  maxReplays: null,
  retryWrong: true,
  voices: ['piano'],
  register: 'normal',
};

describe('Eigene Übungen', () => {
  it('bietet nur Einheiten mit Karten als Bausteine an', () => {
    expect(customUnits(COURSE, UNITS).map((u) => u.id)).toEqual([
      'kurs.u1',
      'kurs.u2',
      'kurs.u3',
      'kurs.u4',
    ]);
  });

  it('fasst gleiche Übungen mit gleichen Einstellungen zusammen', () => {
    const chosen = customUnits(COURSE, UNITS);
    const parts = customParts(chosen);
    expect(parts).toEqual([
      { exercise: 'ex', items: ['a1', 'a2', 'a4'] },
      { exercise: 'ex', items: ['a3'], params: { bars: 4 } },
      { exercise: 'other', items: ['o1'] },
    ]);
    expect(customItemGroups(chosen).map((g) => [g.exercise, g.units.length, g.items])).toEqual([
      ['ex', 2, ['a1', 'a2', 'a4']],
      ['ex', 1, ['a3']],
      ['other', 1, ['o1']],
    ]);
  });

  it('lässt abgewählte Karten und leere Teile weg', () => {
    const chosen = customUnits(COURSE, UNITS);
    expect(customParts(chosen, ['a2', 'a3', 'o1'])).toEqual([
      { exercise: 'ex', items: ['a1', 'a4'] },
    ]);
  });

  it('meldet, was noch fehlt', () => {
    const parts = customParts(customUnits(COURSE, UNITS).slice(0, 1));
    expect(customProblem(DRAFT, parts)).toBeNull();
    expect(customProblem({ ...DRAFT, name: '  ' }, parts)).toBe('noName');
    expect(customProblem({ ...DRAFT, units: [] }, [])).toBe('noUnits');
    expect(customProblem(DRAFT, [])).toBe('noItems');
    expect(customProblem({ ...DRAFT, voices: [] }, parts)).toBe('noVoices');
  });

  it('baut eine freie Sitzung mit den gewählten Einstellungen', () => {
    const parts = customParts(customUnits(COURSE, UNITS));
    const spec = customSessionSpec(
      { ...DRAFT, parts, voices: ['piano', 'epiano'], maxReplays: 1, retryWrong: false },
      42,
    );
    expect(spec.count).toBe(20);
    expect(spec.seed).toBe(42);
    expect(spec.maxReplays).toBe(1);
    expect(spec.retryWrong).toBe(false);
    expect(spec.tempo).toBe(false);
    expect(spec.parts[1]?.config).toEqual({
      items: ['a3'],
      voices: ['piano', 'epiano'],
      register: 'normal',
      params: { bars: 4 },
    });
  });
});
