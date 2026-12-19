import { describe, expect, it } from 'vitest';
import { buildJumpTest } from './jump';
import { placementEntry, placementQuestions, placementSteps } from './placement';
import {
  buildLessons,
  findLesson,
  knownItems,
  MILESTONE_ID,
  relatedItems,
  unitItems,
} from './lessons';
import {
  applyJump,
  applyLessonResult,
  courseState,
  firstUnitOfSection,
  type LessonRef,
} from './progress';
import { recommend, whyNoRecommendation, type CourseSnapshot } from './recommend';
import type { CourseDef, ExerciseInfo, UnitDef, UnitProgressData } from './types';

/** Ähnlichkeit für Tests: gleiche erste Buchstaben = ähnlich. */
const info: ExerciseInfo = {
  supportsHearing: true,
  similarity: (a, b) => (a === b ? 1 : a.slice(0, 1) === b.slice(0, 1) ? 0.9 : 0.2),
};
const noHearing: ExerciseInfo = { ...info, supportsHearing: false };
const lookup = (id: string) => (id === 'plain' ? noHearing : info);

const booklet = { intro: ['x'], examples: [{ item: 'a1' }], tip: 'x' };

function unit(slug: string, section: UnitDef['section'], extra: Partial<UnitDef> = {}): UnitDef {
  return {
    slug,
    title: slug,
    summary: slug,
    section,
    exercise: 'ex',
    kind: 'standard',
    newItems: [],
    booklet,
    ...extra,
  };
}

const UNITS: UnitDef[] = [
  unit('u1', 1, { newItems: ['a1', 'b1'] }),
  unit('u2', 1, { newItems: ['a2'] }),
  unit('u3', 2, { kind: 'review', pool: ['a1', 'b1', 'a2'] }),
  unit('u4', 2, { newItems: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] }),
  unit('u5', 3, {
    exercise: 'plain',
    kind: 'custom',
    stages: [
      { kind: 'intro', title: 'Start', items: ['p1'] },
      { kind: 'milestone', title: 'Ende', items: ['p1', 'p2'] },
    ],
  }),
];

const COURSE: CourseDef = {
  id: 'kurs',
  title: 'Kurs',
  description: '',
  core: true,
  units: UNITS,
};

const lessonsOf = (i: number): LessonRef[] =>
  buildLessons(UNITS, i, lookup).map(({ id, kind, title }) => ({ id, kind, title }));

function progressMap(...entries: UnitProgressData[]): Map<string, UnitProgressData> {
  return new Map(entries.map((e) => [e.unitId, e]));
}

function done(slug: string, extra: Partial<UnitProgressData> = {}): UnitProgressData {
  return {
    unitId: `kurs.${slug}`,
    courseId: 'kurs',
    passed: [],
    completedAt: 1,
    skipped: false,
    goldAt: null,
    updatedAt: 1,
    ...extra,
  };
}

describe('Lektions-Baukasten', () => {
  it('baut eine Standard-Einheit mit Hörphase, fünf Lektionen und Meilenstein', () => {
    const lessons = buildLessons(UNITS, 0, lookup);
    expect(lessons.map((l) => l.kind)).toEqual([
      'intro',
      'practice',
      'vary',
      'mix',
      'tempo',
      'milestone',
    ]);
    expect(lessons.map((l) => l.id)).toEqual(['1', '2', '3', '4', '5', MILESTONE_ID]);
    expect(lessons[0]?.hearing).toEqual(['a1', 'b1', 'a1', 'b1']);
    expect(lessons[0]?.questions).toBe(8);
    expect(lessons[4]?.tempo).toBe(true);
    const milestone = lessons.at(-1);
    expect(milestone).toMatchObject({ passAt: 0.85, maxReplays: 1, allowSlower: false });
    expect(lessons[1]?.passAt).toBe(0.8);
    expect(findLesson(lessons, '3')?.register).toBe('wide');
    expect(findLesson(lessons, 'x')).toBeNull();
  });

  it('stellt eine einzelne neue Karte dem Ähnlichsten gegenüber und mischt Bekanntes', () => {
    const lessons = buildLessons(UNITS, 1, lookup);
    expect(knownItems(UNITS, 1)).toEqual(['a1', 'b1']);
    expect(relatedItems(UNITS[1]!, ['a1', 'b1'], info)).toEqual(['a1', 'b1']);
    expect(lessons[0]?.hearing).toEqual(['a2', 'a1', 'a2', 'a1']);
    expect(lessons[0]?.items).toEqual(['a2', 'a1']);
    expect(lessons[3]?.items).toEqual(['a1', 'b1', 'a2']);
    expect(lessons[3]?.weights).toEqual({ a1: 1, b1: 1, a2: 3 });
  });

  it('nimmt beim Üben nur bekannte Karten aus dem eigenen Pool der Einheit mit', () => {
    const unit = { ...UNITS[1]!, pool: ['b1', 'a2'] };
    expect(relatedItems(unit, ['a1', 'b1'], info)).toEqual(['b1']);
  });

  it('baut Wiederholungs-Einheiten aus dreimal Mischen, Tempo und Meilenstein', () => {
    const lessons = buildLessons(UNITS, 2, lookup);
    expect(lessons.map((l) => l.kind)).toEqual(['mix', 'mix', 'mix', 'tempo', 'milestone']);
    expect(lessons[1]?.voices).not.toBe('default');
  });

  it('gibt großen Einheiten zwei Lektionen mehr', () => {
    const lessons = buildLessons(UNITS, 3, lookup);
    expect(lessons.map((l) => l.kind)).toEqual([
      'intro',
      'intro',
      'practice',
      'practice',
      'vary',
      'mix',
      'tempo',
      'milestone',
    ]);
    expect(lessons[0]?.items).toHaveLength(4);
    expect(lessons[1]?.items).toHaveLength(2);
  });

  it('übernimmt eigene Lektionsfolgen und verlangt den Meilenstein am Ende', () => {
    const lessons = buildLessons(UNITS, 4, lookup);
    expect(lessons.map((l) => [l.id, l.title, l.hearing.length])).toEqual([
      ['1', 'Start', 0],
      [MILESTONE_ID, 'Ende', 0],
    ]);
    expect(unitItems(UNITS[4]!)).toEqual(['p1', 'p2']);
    const broken = [
      unit('x', 1, { kind: 'custom', stages: [{ kind: 'intro', title: 'a', items: ['a'] }] }),
    ];
    expect(() => buildLessons(broken, 0, lookup)).toThrow();
    expect(() => buildLessons(UNITS, 9, lookup)).toThrow();
  });
});

describe('Fortschritt und Freischaltung', () => {
  it('schaltet am Anfang nur die erste Lektion der ersten Einheit frei', () => {
    const state = courseState(COURSE, UNITS, new Map(), lessonsOf);
    expect(state.units.map((u) => u.status)).toEqual([
      'open',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
    expect(state.units[0]?.lessons.map((l) => l.status)).toEqual([
      'open',
      'locked',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
    expect(state.current).toBe(0);
    expect(state.section).toBe(1);
    expect(state.units[0]?.nextLesson).toBe('1');
  });

  it('geht Lektion für Lektion weiter und schließt mit dem Meilenstein ab', () => {
    let record = applyLessonResult(undefined, 'kurs', 'u1', '1', true, 10);
    record = applyLessonResult(record, 'kurs', 'u1', '2', false, 11);
    expect(record.passed).toEqual(['1']);
    let state = courseState(COURSE, UNITS, progressMap(record), lessonsOf);
    expect(state.units[0]?.nextLesson).toBe('2');

    for (const id of ['2', '3', '4', '5', MILESTONE_ID]) {
      record = applyLessonResult(record, 'kurs', 'u1', id, true, 20);
    }
    expect(record.completedAt).toBe(20);
    state = courseState(COURSE, UNITS, progressMap(record), lessonsOf);
    expect(state.units[0]?.status).toBe('completed');
    expect(state.units[1]?.status).toBe('open');
    expect(state.current).toBe(1);
    expect(state.completedCount).toBe(1);

    // Doppelt bestanden zählt nur einmal, der Abschlusszeitpunkt bleibt.
    const again = applyLessonResult(record, 'kurs', 'u1', '2', true, 30);
    expect(again.passed.filter((p) => p === '2')).toHaveLength(1);
    expect(again.completedAt).toBe(20);
  });

  it('markiert später erschienene Einheiten vor der Position als neu', () => {
    const state = courseState(COURSE, UNITS, progressMap(done('u1'), done('u3')), lessonsOf);
    expect(state.units[1]).toMatchObject({ status: 'open', isNew: true });
    expect(state.units[3]?.status).toBe('open');
    // Aktuell bleibt die reguläre nächste Einheit.
    expect(state.current).toBe(3);
  });

  it('zeigt Gold und blockiert fehlende Voraussetzungen', () => {
    const units = [
      UNITS[0]!,
      unit('braucht', 1, { newItems: ['z'], requires: [{ course: 'andere', unit: 'x' }] }),
    ];
    const state = courseState(
      COURSE,
      units,
      progressMap(done('u1', { goldAt: 5 })),
      () => [],
      () => false,
    );
    expect(state.units[0]?.status).toBe('gold');
    expect(state.units[1]).toMatchObject({
      status: 'locked',
      missing: [{ course: 'andere', unit: 'x' }],
      nextLesson: null,
    });
    // Die gesperrte Einheit ist die aktuelle: Der Kurs gilt nicht als abgeschlossen.
    expect(state.current).toBe(1);
  });

  it('Voraussetzung auf der ersten Einheit: Kurs bleibt offen, nichts dahinter wird frei', () => {
    const units = [
      unit('erst', 1, { newItems: ['z'], requires: [{ course: 'andere', unit: 'x' }] }),
      UNITS[1]!,
    ];
    const state = courseState(COURSE, units, new Map(), lessonsOf, () => false);
    expect(state.current).toBe(0);
    expect(state.units.map((u) => u.status)).toEqual(['locked', 'locked']);
    expect(state.units[0]?.nextLesson).toBeNull();
  });

  it('überspringt per Springen-Test alles davor', () => {
    const changed = applyJump('kurs', UNITS, 3, progressMap(done('u1')), 50);
    expect(changed.map((c) => [c.unitId, c.skipped, c.completedAt])).toEqual([
      ['kurs.u2', true, 50],
      ['kurs.u3', true, 50],
    ]);
    const state = courseState(COURSE, UNITS, progressMap(done('u1'), ...changed), lessonsOf);
    expect(state.current).toBe(3);
    expect(state.units[1]?.skipped).toBe(true);
    expect(firstUnitOfSection(UNITS, 2)).toBe(2);
    expect(firstUnitOfSection(UNITS, 5)).toBe(-1);
  });

  it('baut Springen-Tests über mehrere Übungen', () => {
    const test = buildJumpTest(UNITS, 0, 5);
    expect(test?.parts.map((p) => [p.exercise, p.items])).toEqual([
      ['ex', ['a1', 'b1', 'a2', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6']],
      ['plain', ['p1', 'p2']],
    ]);
    expect(test?.questions).toBe(20);
    expect(buildJumpTest(UNITS, 0, 2)?.questions).toBe(15);
    expect(buildJumpTest(UNITS, 2, 2)).toBeNull();
    expect(buildJumpTest(UNITS, 0, 9)).toBeNull();
  });
});

describe('Einstufungstest', () => {
  it('prüft Abschnitt für Abschnitt ab der aktuellen Einheit', () => {
    const steps = placementSteps(UNITS, 0);
    expect(steps.map((s) => [s.section, s.test.from, s.test.to])).toEqual([
      [1, 0, 2],
      [2, 2, 4],
      [3, 4, 5],
    ]);
    expect(steps.map((s) => s.test.questions)).toEqual([6, 6, 6]);
    // Mitten im Abschnitt: Der erste Schritt beginnt bei der aktuellen Einheit.
    expect(placementSteps(UNITS, 3).map((s) => [s.section, s.test.from, s.test.to])).toEqual([
      [2, 3, 4],
      [3, 4, 5],
    ]);
    expect(placementSteps(UNITS, 5)).toEqual([]);
  });

  it('zählt Fragen nach Einheiten und hält die Grenzen des Kurses ein', () => {
    expect(placementQuestions(1)).toBe(6);
    expect(placementQuestions(4)).toBe(8);
    expect(placementQuestions(9)).toBe(10);
    expect(placementQuestions(9, 8)).toBe(8);
    expect(placementQuestions(2, 3)).toBe(3);
    expect(placementSteps(UNITS, 0, { questions: 4, replays: 3 })[0]?.test).toMatchObject({
      questions: 4,
      maxReplays: 3,
    });
  });

  it('nennt den Einstieg nach bestandenen Abschnitten', () => {
    const steps = placementSteps(UNITS, 0);
    expect(placementEntry(steps, 0, UNITS.length)).toBe(0);
    expect(placementEntry(steps, 1, UNITS.length)).toBe(2);
    expect(placementEntry(steps, 2, UNITS.length)).toBe(4);
    // Alles bestanden: Der Kurs ist erledigt.
    expect(placementEntry(steps, 3, UNITS.length)).toBeNull();
    expect(placementEntry([], 0, UNITS.length)).toBeNull();
  });

  it('lässt Abschnitte ohne abfragbare Bausteine aus', () => {
    const units = [
      unit('x1', 1, { newItems: ['a1'] }),
      unit('x2', 2, { kind: 'review', pool: [] }),
      unit('x3', 3, { newItems: ['a2'] }),
    ];
    const steps = placementSteps(units, 0);
    expect(steps.map((s) => s.section)).toEqual([1, 3]);
    // Wer Abschnitt 3 besteht, hat auch den leeren Abschnitt 2 erledigt.
    expect(placementEntry(steps, 1, units.length)).toBe(1);
    expect(placementEntry(steps, 2, units.length)).toBeNull();
  });
});

describe('Weiter lernen', () => {
  function snapshot(
    id: string,
    sectionOfCurrent: UnitDef['section'],
    lastActivity: number | null,
    core = true,
  ): CourseSnapshot {
    const units = [unit('a', sectionOfCurrent, { newItems: ['a1'] })];
    const course: CourseDef = { id, title: id, description: '', core, units };
    return {
      state: courseState(course, units, new Map(), (i) =>
        buildLessons(units, i, lookup).map(({ id: lid, kind, title }) => ({
          id: lid,
          kind,
          title,
        })),
      ),
      lastActivity,
    };
  }

  it('startet ohne Vorgeschichte mit dem ersten Kernkurs', () => {
    expect(recommend([snapshot('zusatz', 1, null, false), snapshot('kern', 1, null)])).toEqual({
      courseId: 'kern',
      unitIndex: 0,
      lessonId: '1',
      reason: 'start',
    });
  });

  it('bleibt im zuletzt genutzten Kurs', () => {
    const rec = recommend([snapshot('a', 2, 100), snapshot('b', 2, 200)]);
    expect(rec).toMatchObject({ courseId: 'b', reason: 'continue' });
  });

  it('holt einen Kernkurs nach vorn, der mehr als einen Abschnitt zurückliegt', () => {
    expect(recommend([snapshot('vorn', 3, 200), snapshot('hinten', 1, 100)])).toMatchObject({
      courseId: 'hinten',
      reason: 'catchUp',
    });
    expect(recommend([snapshot('vorn', 2, 200), snapshot('hinten', 1, 100)])).toMatchObject({
      courseId: 'vorn',
      reason: 'continue',
    });
  });

  it('überspringt Kurse, deren aktuelle Einheit eine Voraussetzung braucht', () => {
    const units = [unit('a', 1, { newItems: ['a1'], requires: [{ course: 'andere', unit: 'x' }] })];
    const course: CourseDef = { id: 'gesperrt', title: '', description: '', core: true, units };
    const blocked: CourseSnapshot = {
      state: courseState(
        course,
        units,
        new Map(),
        () => [],
        () => false,
      ),
      lastActivity: 300,
    };
    expect(blocked.state.current).toBe(0);
    expect(recommend([blocked, snapshot('frei', 1, 100)])).toMatchObject({ courseId: 'frei' });
    expect(recommend([blocked])).toBeNull();
  });

  it('empfiehlt nie Zusatzkurse', () => {
    expect(recommend([snapshot('zusatz', 1, 100, false)])).toBeNull();
  });

  it('sagt ehrlich, warum nichts vorgeschlagen wird', () => {
    const finished = (core: boolean) => {
      const course: CourseDef = { ...COURSE, core };
      return courseState(course, UNITS, progressMap(...UNITS.map((u) => done(u.slug))), lessonsOf);
    };
    expect(finished(true).current).toBeNull();
    // Alles fertig.
    expect(whyNoRecommendation([finished(true), finished(false)])).toEqual({ kind: 'allDone' });
    // Kernkurse fertig, ein Zusatzkurs offen: nicht „alles geschafft“ melden.
    expect(whyNoRecommendation([finished(true), snapshot('zusatz', 1, null, false).state])).toEqual(
      { kind: 'coreDone', extras: ['zusatz'] },
    );
    // Ein Kernkurs ist offen, aber gesperrt (recommend gibt null).
    expect(whyNoRecommendation([finished(true), snapshot('kern', 1, null).state])).toEqual({
      kind: 'blocked',
    });
  });
});
