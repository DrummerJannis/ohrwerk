import { describe, expect, it } from 'vitest';
import type { AbTask } from '@/audio/effects';
import { createRng } from '@/generators/rng';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import { examSessionSpec } from '@/exercises/exam';
import { createSession, type SessionSpec } from '@/exercises/runner/session';
import { EXAM_CONDITIONS, EXAM_UNIT_PASS, TRIAL_CONDITIONS } from '@/learning/exam';
import { buildLessons, INTRO_GROUP, LARGE_UNIT, MILESTONE_ID } from '@/learning/courses/lessons';
import { placementSteps } from '@/learning/courses/placement';
import { customParts, customSessionSpec, customUnits } from '@/learning/custom';
import { placementSessionSpec } from '@/learning/courses/session-spec';
import type { LessonSpec } from '@/learning/courses/types';
import { answerModeOf } from '@/exercises/types';
import { CLASSICAL_EXAM, JAZZ_EXAM } from '../exams';
import { EXAM_PREP_ID, sectionFourRefs } from './exam-prep';
import { COURSES } from './index';

function toSession(lesson: LessonSpec, count: number, seed: number): SessionSpec {
  return {
    parts: [
      {
        exercise: lesson.exercise,
        config: {
          items: lesson.items,
          ...(lesson.answerItems ? { answerItems: lesson.answerItems } : {}),
          voices: lesson.voices === 'default' ? ['piano'] : lesson.voices,
          register: lesson.register,
          ...(lesson.params ? { params: lesson.params } : {}),
        },
        ...(lesson.weights ? { weights: lesson.weights } : {}),
      },
    ],
    count,
    seed,
    retryWrong: true,
    passAt: lesson.passAt,
    tempo: lesson.tempo,
    rtGoalMs: lesson.rtGoalMs,
    maxReplays: lesson.maxReplays,
    allowSlower: lesson.allowSlower,
  };
}

/** Prüfungslektionen: Teile mit gültigen Karten, Sitzungen lösbar, Meilenstein unter Prüfung. */
function expectExamLessons(milestonePass: number, lessons: readonly LessonSpec[]) {
  expect(lessons.at(-1)?.id).toBe(MILESTONE_ID);
  expect(lessons.at(-1)?.passAt).toBe(milestonePass);
  expect(lessons.at(-1)?.exam?.conditions).toEqual(EXAM_CONDITIONS);
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  lessons.forEach((lesson, li) => {
    const exam = lesson.exam;
    if (!exam) throw new Error(`${lesson.title}: keine Prüfungslektion`);
    expect(exam.parts.length).toBeGreaterThan(0);
    for (let seed = 0; seed < 8; seed++) {
      const spec = examSessionSpec(exam.parts, {
        seed: 500 + li * 10 + seed,
        voices: ['piano'],
        conditions: exam.conditions,
      });
      const session = createSession(spec, exerciseLogic);
      expect(session.slots).toHaveLength(lesson.questions);
      for (const slot of session.slots) {
        const logic = exerciseLogic(slot.exercise);
        expect(logic.evaluate(slot.q, logic.solution(slot.q)).correct).toBe(true);
      }
    }
  });
}

/**
 * Kurs-Vertragstest (PLAN.md, Abschnitt 9): Jede Einheit hat eine vorhandene Übung, ein Lernheft,
 * aufsteigende Abschnitte, gültige Voraussetzungen und Lektionen mit 200 gültigen Fragen.
 */
describe.each(COURSES.map((c) => [c.id, c] as const))('Kurs %s', (_, course) => {
  const units = course.units.filter((u) => hasExercise(u.exercise));

  it('hat eindeutige Einheiten mit aufsteigenden Abschnitten', () => {
    expect(units.length).toBeGreaterThan(0);
    const slugs = course.units.map((u) => u.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
    course.units.forEach((u, i) => {
      if (i > 0) expect(u.section).toBeGreaterThanOrEqual(course.units[i - 1]?.section ?? 1);
    });
  });

  it('hat zu jeder Einheit ein vollständiges Lernheft', () => {
    for (const unit of course.units) {
      expect(unit.title.length, unit.slug).toBeGreaterThan(0);
      expect(unit.summary.length, unit.slug).toBeGreaterThan(0);
      expect(unit.booklet.intro.length, unit.slug).toBeGreaterThan(0);
      expect(unit.booklet.tip.length, unit.slug).toBeGreaterThan(0);
      expect(unit.booklet.examples.length, unit.slug).toBeGreaterThan(0);
      if (!hasExercise(unit.exercise)) continue;
      const logic = exerciseLogic(unit.exercise);
      for (const example of unit.booklet.examples) {
        expect(logic.isItem(example.item), `${unit.slug}: ${example.item}`).toBe(true);
      }
    }
  });

  it('verweist nur auf vorhandene Voraussetzungen', () => {
    for (const unit of course.units) {
      for (const ref of unit.requires ?? []) {
        const target = COURSES.find((c) => c.id === ref.course);
        expect(
          target?.units.some((u) => u.slug === ref.unit),
          `${unit.slug} → ${ref.unit}`,
        ).toBe(true);
      }
    }
  });

  it('Eigene Übung aus allen Einheiten liefert lösbare Fragen', () => {
    const chosen = customUnits(course, units);
    const parts = customParts(chosen);
    if (course.id === EXAM_PREP_ID) {
      expect(parts).toEqual([]);
      return;
    }
    expect(parts.length).toBeGreaterThan(0);
    const spec = customSessionSpec(
      {
        parts,
        questions: 50,
        maxReplays: null,
        retryWrong: true,
        voices: ['piano', 'epiano'],
        register: 'wide',
      },
      123,
    );
    const session = createSession(spec, exerciseLogic);
    expect(session.slots).toHaveLength(50);
    for (const slot of session.slots) {
      const logic = exerciseLogic(slot.exercise);
      expect(logic.evaluate(slot.q, logic.solution(slot.q)).correct).toBe(true);
    }
  });

  it('Einstufung: Abschnitt für Abschnitt bis zum Kursende, mit lösbaren Fragen', () => {
    const steps = placementSteps(units, 0, course.jump);
    if (course.id === EXAM_PREP_ID) {
      // Prüfungseinheiten lassen sich nicht überspringen.
      expect(steps).toEqual([]);
      return;
    }
    expect(steps.length).toBeGreaterThan(0);
    expect(steps[0]?.test.from).toBe(0);
    expect(steps.at(-1)?.test.to).toBe(units.length);
    steps.forEach((step, i) => {
      if (i > 0) expect(step.test.from).toBe(steps[i - 1]?.test.to);
      expect(step.section).toBe(units[step.test.from]?.section);
      expect(step.test.questions).toBeGreaterThanOrEqual(course.jump?.questions ? 1 : 6);
      expect(step.test.questions).toBeLessThanOrEqual(10);
      const spec = placementSessionSpec(step.test, 77 + i);
      expect(spec.retryWrong).toBe(false);
      const session = createSession(spec, exerciseLogic);
      expect(session.slots).toHaveLength(step.test.questions);
      for (const slot of session.slots) {
        const logic = exerciseLogic(slot.exercise);
        expect(logic.evaluate(slot.q, logic.solution(slot.q)).correct).toBe(true);
      }
    });
  });

  it.each(units.map((u, i) => [u.slug, i] as const))(
    'Einheit %s: Lektionen sind vollständig und liefern 200 gültige Fragen',
    (_slug, index) => {
      const unit = units[index];
      if (!unit) throw new Error('Einheit fehlt');
      const lessons = buildLessons(units, index, exerciseLogic);
      if (unit.exam) {
        expectExamLessons(unit.passAt?.milestone ?? EXAM_UNIT_PASS, lessons);
        return;
      }
      const logic = exerciseLogic(unit.exercise);

      expect(lessons.at(-1)?.id).toBe(MILESTONE_ID);
      expect(lessons.at(-1)?.passAt).toBe(unit.passAt?.milestone ?? 0.85);
      expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
      if (unit.kind === 'standard') {
        // Kennenlernen je Gruppe, Üben (große Einheiten zweimal), Variieren, Mischen, Tempo, Meilenstein.
        const large = unit.newItems.length >= LARGE_UNIT;
        const groups =
          unit.introGroups?.length ?? (large ? Math.ceil(unit.newItems.length / INTRO_GROUP) : 1);
        expect(lessons).toHaveLength(groups + (large ? 2 : 1) + 4);
      }
      if (unit.kind === 'review') {
        expect(lessons.filter((l) => l.kind === 'mix')).toHaveLength(3);
      }

      lessons.forEach((lesson, li) => {
        expect(lesson.items.length, lesson.title).toBeGreaterThan(0);
        for (const item of [...lesson.items, ...(lesson.answerItems ?? []), ...lesson.hearing]) {
          expect(logic.isItem(item), `${lesson.title}: ${item}`).toBe(true);
        }
        if (lesson.kind === 'intro' && logic.supportsHearing) {
          expect(lesson.hearing.length).toBeGreaterThan(0);
        }
        // Choice-Übungen brauchen mindestens zwei Antworten.
        const session = createSession(toSession(lesson, 200, 1000 + li), exerciseLogic);
        expect(session.slots).toHaveLength(200);
        const config = toSession(lesson, 1, 1).parts[0]?.config;
        if (!config) throw new Error('Config fehlt');
        for (const slot of session.slots) {
          expect(lesson.items).toContain(slot.q.item);
          const solution = logic.solution(slot.q);
          expect(logic.evaluate(slot.q, solution).correct).toBe(true);
          if (answerModeOf(logic, slot.q) === 'choice') {
            const choices = logic.choices(config, slot.q);
            expect(choices.length).toBeGreaterThanOrEqual(2);
            expect(choices).toContain(solution);
          }
        }
      });
    },
    // Lange Vom-Blatt- und Diktat-Einheiten erzeugen hier über 800 achttaktige Melodien.
    30_000,
  );
});

describe('Abschnitt 6: Meisterschaft (D-128)', () => {
  it.each(COURSES.filter((c) => c.id !== EXAM_PREP_ID).map((c) => [c.id, c] as const))(
    '%s endet mit einer Meisterrunde ab 95 Prozent, davor strengere Grenzen',
    (_id, course) => {
      const mastery = course.units.filter((u) => u.section === 6);
      expect(mastery.length).toBeGreaterThanOrEqual(3);
      // Abschnitt 6 steht am Ende, die Meisterrunde zuletzt.
      expect(course.units.slice(-mastery.length)).toEqual(mastery);
      const last = mastery.at(-1);
      expect(last?.slug).toMatch(/^meister(runde|pruefung)$/);
      expect(last?.passAt?.milestone).toBe(0.95);
      for (const unit of mastery) {
        expect(unit.passAt?.milestone ?? 0, unit.slug).toBeGreaterThanOrEqual(0.9);
        expect(unit.passAt?.lesson ?? 0, unit.slug).toBeGreaterThanOrEqual(0.85);
      }
    },
  );
});

describe('Kurse aus Phase 4', () => {
  it('Tonhöhe, Absolutes Gehör und Musiklehre (alle 22 Einheiten, Phase 4, 7 und 8)', () => {
    const titles = (id: string) => COURSES.find((c) => c.id === id)?.units.map((u) => u.title);
    expect(titles('pitch')).toHaveLength(20);
    expect(titles('absolute')).toHaveLength(26);
    expect(titles('theory')).toEqual([
      'Weiße Tasten',
      'Schwarze Tasten',
      'Ganz- und Halbtonschritte',
      'Notenwerte und Pausen',
      'Takt und Taktarten',
      'Violinschlüssel',
      'Die Durtonleiter',
      'Bassschlüssel',
      'Hilfslinien und Oktaven',
      'Intervalle bestimmen',
      'Rein, groß, klein',
      'Quintenzirkel',
      'Moll und Paralleltonarten',
      'Dreiklänge bauen',
      'Stufen und Funktionen',
      'Übermäßig und vermindert',
      'Umkehrungen und Generalbass',
      'Septakkorde und Akkordsymbole',
      'Kadenzen und Schlüsse',
      'Modi und Skalen',
      'Jazz-Symbole und Optionstöne',
      'Erweiterte Funktionstheorie',
      'Alle Tonarten',
      'Jedes Intervall bauen',
      'Optionsakkorde lesen und bauen',
      'Stufen und Funktionen in Moll',
      'Notenwerte und Takt im Tempo',
      'Meisterrunde',
    ]);
    const theory = COURSES.find((c) => c.id === 'theory')?.units ?? [];
    // Abschnitte wie in KURSE.md 3.4.
    expect(theory.map((u) => u.section)).toEqual([
      1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6,
    ]);
    // Abschnitt 6: Jede Wissensfrage kommt irgendwo im Kurs vor.
    const taught = new Set(
      theory.flatMap((_unit, i) => buildLessons(theory, i, exerciseLogic).flatMap((l) => l.items)),
    );
    for (const id of new Set(theory.map((u) => u.exercise))) {
      for (const item of exerciseLogic(id).allItems()) expect(taught.has(item), item).toBe(true);
    }
    // Phase 8: fünf Wissensübungen mit Notenbild.
    expect(new Set(theory.slice(9, 22).map((u) => u.exercise))).toEqual(
      new Set(['theory.interval', 'theory.key', 'theory.chord', 'theory.function', 'theory.scale']),
    );
    expect(COURSES.find((c) => c.id === 'absolute')?.core).toBe(false);
  });

  it('Absolutes Gehör: feste Lage und Klangfarbe, 90 % zum Weiterkommen', () => {
    const units = COURSES.find((c) => c.id === 'absolute')?.units ?? [];
    const lessons = buildLessons(units, 3, exerciseLogic);
    for (const lesson of lessons) {
      expect(lesson.register).toBe('narrow');
      expect(lesson.voices).toEqual(['piano']);
    }
    expect(lessons.at(-1)?.passAt).toBe(0.9);
    const timbres = units.findIndex((u) => u.slug === 'klangfarben-lagen');
    const wide = buildLessons(units, timbres, exerciseLogic);
    expect(wide.every((l) => l.register === 'wide')).toBe(true);
    expect(wide.at(-1)?.items).toHaveLength(12);
  });

  it('Absolutes Gehör: Meisterschaft mit allen Arten, Singen und 95 % am Ende (D-128)', () => {
    const units = COURSES.find((c) => c.id === 'absolute')?.units ?? [];
    expect(units.filter((u) => u.section === 6).map((u) => u.slug)).toEqual([
      'kurze-toene',
      'blitzrunde',
      'verstimmte-toene',
      'unterer-ton-weiss',
      'unterer-ton-alle',
      'akkord-grundton-weiss',
      'akkord-grundton-alle',
      'tonart-weiss',
      'tonart-alle',
      'letzter-ton',
      'singen-weiss',
      'singen-alle',
      'meisterpruefung',
    ]);
    expect(units.find((u) => u.slug === 'singen-weiss')?.exercise).toBe('sing.absolute');
    const last = buildLessons(units, units.length - 1, exerciseLogic);
    expect(last.every((l) => l.register === 'wide')).toBe(true);
    expect(last.at(-1)?.items).toHaveLength(84);
    expect(last.at(-1)?.passAt).toBe(0.95);
    const blitz = buildLessons(
      units,
      units.findIndex((u) => u.slug === 'blitzrunde'),
      exerciseLogic,
    );
    expect(blitz.some((l) => l.tempo && l.rtGoalMs === 2000)).toBe(true);
  });
});

describe('Kurs Intervalle', () => {
  const course = COURSES.find((c) => c.id === 'intervals');

  it('enthält alle 34 Einheiten aus KURSE.md, Einheit 23 ist „Intervalle singen“', () => {
    expect(course?.units).toHaveLength(34);
    expect(course?.units.map((u) => u.section)).toEqual([
      1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 6, 6, 6,
      6, 6, 6,
    ]);
    expect(course?.units[0]?.title).toBe('Oktave und Quinte');
    expect(course?.units[22]?.exercise).toBe('interval.sing');
    expect(course?.units[22]?.requires).toEqual([{ course: 'singing', unit: 'ton-treffen' }]);
    expect(course?.units[27]?.title).toBe('Prüfungsrunde');
    expect(course?.units.at(-1)?.slug).toBe('meisterrunde');
  });

  it('Meisterschaft: Ketten bis 8 Töne, alle 75 Karten auf allen Klangfarben (D-128)', () => {
    const units = course?.units ?? [];
    const chains = buildLessons(
      units,
      units.findIndex((u) => u.slug === 'ketten-7-8'),
      exerciseLogic,
    );
    expect(chains.at(-1)?.items).toEqual(['chain:7', 'chain:8']);
    const last = buildLessons(units, units.length - 1, exerciseLogic);
    expect(last.at(-1)?.items).toHaveLength(75);
    expect(last.at(-1)?.voices).toHaveLength(5);
    expect(last.at(-1)?.passAt).toBe(0.95);
  });
});

describe('Kurse aus Phase 5', () => {
  const chords = COURSES.find((c) => c.id === 'chords');
  const scales = COURSES.find((c) => c.id === 'scales');

  it('Akkorde: 33 Einheiten, Einheit 16 ist „Akkordtöne singen“', () => {
    expect(chords?.units).toHaveLength(33);
    expect(chords?.units.map((u) => u.section)).toEqual([
      1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6,
      6, 6,
    ]);
    expect(chords?.units[15]?.exercise).toBe('chord.singTones');
    const exercises = new Set(chords?.units.map((u) => u.exercise));
    expect([...exercises].sort()).toEqual([
      'chord.inversion',
      'chord.outerVoice',
      'chord.play',
      'chord.quality',
      'chord.singTones',
    ]);
  });

  it('Tonleitern: 24 Einheiten mit allen drei Übungen', () => {
    expect(scales?.units).toHaveLength(24);
    const exercises = new Set(scales?.units.map((u) => u.exercise));
    expect([...exercises].sort()).toEqual([
      'scale.identify',
      'scale.modeOverDrone',
      'scale.wrongNote',
    ]);
  });

  it('Voicing-Einheit nutzt Shell und Rootless, Prüfung nur Klavier mit 90 %', () => {
    const units = chords?.units ?? [];
    const shell = units.findIndex((u) => u.slug === 'shell-rootless');
    for (const lesson of buildLessons(units, shell, exerciseLogic)) {
      expect(lesson.params?.voicings).toEqual(['shell', 'rootless']);
    }
    const exam = buildLessons(
      units,
      units.findIndex((u) => u.slug === 'alle-akkorde'),
      exerciseLogic,
    );
    expect(exam.every((l) => l.voices.length === 1 && l.voices[0] === 'piano')).toBe(true);
    expect(exam.at(-1)?.passAt).toBe(0.9);
  });

  it('Meisterschaft: alle 28 Akkordarten auf allen Klangfarben mit 95 % (D-128)', () => {
    const units = chords?.units ?? [];
    const last = buildLessons(units, units.length - 1, exerciseLogic);
    expect(last.at(-1)?.items).toHaveLength(28);
    expect(last.at(-1)?.voices).toHaveLength(5);
    expect(last.at(-1)?.passAt).toBe(0.95);
    const scaleUnits = scales?.units ?? [];
    const scaleLast = buildLessons(scaleUnits, scaleUnits.length - 1, exerciseLogic);
    expect(scaleLast.at(-1)?.passAt).toBe(0.95);
    expect(scaleLast.at(-1)?.items).toContain('scale:dorisch');
  });

  it('Außenstimmen: Bass und Oberstimme getrennt einführen', () => {
    const units = chords?.units ?? [];
    const index = units.findIndex((u) => u.slug === 'aussenstimmen');
    const intros = buildLessons(units, index, exerciseLogic).filter((l) => l.kind === 'intro');
    expect(intros).toHaveLength(2);
    expect(intros[0]?.items.every((i) => i.startsWith('outer:bass'))).toBe(true);
    expect(intros[1]?.items.every((i) => i.startsWith('outer:top'))).toBe(true);
  });
});

describe('Kurs aus Phase 6: Tonstufen', () => {
  const degrees = COURSES.find((c) => c.id === 'degrees');
  const units = degrees?.units ?? [];

  it('27 Einheiten in sechs Abschnitten, Einheit 14 ist „Stufen singen“', () => {
    expect(units).toHaveLength(27);
    expect(units.map((u) => u.section)).toEqual([
      1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6,
    ]);
    expect(units[13]?.exercise).toBe('sing.scaleTriad');
    expect(new Set(units.map((u) => u.exercise))).toEqual(
      new Set(['degree.single', 'degree.sequence', 'sing.scaleTriad']),
    );
  });

  it('„Stufen über Drone“ spielt ohne Kadenz, „Alle Oktaven“ in weiter Lage', () => {
    const drone = units.findIndex((u) => u.slug === 'ueber-drone');
    for (const lesson of buildLessons(units, drone, exerciseLogic)) {
      expect(lesson.params?.frame).toBe('drone');
    }
    const wide = units.findIndex((u) => u.slug === 'alle-oktaven');
    for (const lesson of buildLessons(units, wide, exerciseLogic)) {
      expect(lesson.register).toBe('wide');
    }
  });

  it('Modale Stufen: Dorisch und Mixolydisch getrennt einführen', () => {
    const index = units.findIndex((u) => u.slug === 'modal');
    const intros = buildLessons(units, index, exerciseLogic).filter((l) => l.kind === 'intro');
    expect(intros).toHaveLength(2);
    expect(intros[0]?.hearing.every((i) => i.startsWith('degree:dorian:'))).toBe(true);
    expect(intros[1]?.hearing.every((i) => i.startsWith('degree:mixolydian:'))).toBe(true);
  });

  it('Blitzrunde: alle Stufen, knappes Zeitziel, 90 % im Meilenstein', () => {
    const index = units.findIndex((u) => u.slug === 'blitzrunde');
    const lessons = buildLessons(units, index, exerciseLogic);
    expect(lessons.find((l) => l.kind === 'tempo')?.rtGoalMs).toBe(1800);
    expect(lessons.at(-1)?.passAt).toBe(0.9);
    expect(lessons.at(-1)?.items).toHaveLength(21);
  });
});

describe('Kurs aus Phase 6b/6c: Harmonik', () => {
  const harmony = COURSES.find((c) => c.id === 'harmony');
  const units = harmony?.units ?? [];

  it('alle 36 Einheiten aus KURSE.md 3.8, Abschnitte 2 bis 6', () => {
    expect(units).toHaveLength(36);
    expect(units.map((u) => u.section)).toEqual([
      2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6,
      6, 6, 6, 6, 6,
    ]);
    expect(units.map((u) => u.exercise).slice(15, 27)).toEqual([
      'harmony.chromatic',
      'harmony.chromatic',
      'harmony.chromatic',
      'harmony.progression',
      'harmony.progression',
      'harmony.dictation',
      'harmony.chromatic',
      'harmony.chromatic',
      'harmony.chromatic',
      'harmony.modulation',
      'harmony.modulation',
      'harmony.dictation',
    ]);
    expect(units[0]?.requires).toEqual([{ course: 'degrees', unit: 'dreiklangstoene' }]);
  });

  it('Blues und ii–V–I mischen nur ihre eigenen Folgen', () => {
    for (const slug of ['blues', 'ii-v-i']) {
      const index = units.findIndex((u) => u.slug === slug);
      const lessons = buildLessons(units, index, exerciseLogic);
      for (const lesson of lessons) expect(lesson.items.length).toBeLessThanOrEqual(3);
    }
  });

  it('Chromatik in Moll und im Jazz bleibt unter sich', () => {
    for (const slug of ['tritonus-substitution', 'neapolitaner-uebermaessig']) {
      const index = units.findIndex((u) => u.slug === slug);
      const own = new Set(units[index]?.newItems);
      for (const lesson of buildLessons(units, index, exerciseLogic)) {
        for (const item of lesson.items) expect(own.has(item), `${slug}: ${item}`).toBe(true);
      }
    }
  });

  it('jede Chromatik-Lektion hat mindestens zwei Antworten in jeder Tonart', () => {
    for (const [index, unit] of units.entries()) {
      if (unit.exercise !== 'harmony.chromatic' && unit.exercise !== 'harmony.modulation') continue;
      for (const lesson of buildLessons(units, index, exerciseLogic)) {
        for (const mode of ['major', 'minor']) {
          const inMode = lesson.items.filter((i) => i.split(':')[1] === mode);
          if (inMode.length > 0) expect(inMode.length, `${unit.slug} ${mode}`).toBeGreaterThan(1);
        }
      }
    }
  });

  it('Alle Akkorde in Dur: der Meilenstein mischt alle sieben Stufen', () => {
    const index = units.findIndex((u) => u.slug === 'alle-dur');
    const lessons = buildLessons(units, index, exerciseLogic);
    expect(lessons.at(-1)?.items).toHaveLength(7);
  });
});

describe('Kurs Nach Gehör spielen (Phase 6c und 10)', () => {
  const byEar = COURSES.find((c) => c.id === 'by-ear');
  const units = byEar?.units ?? [];

  it('alle 21 Einheiten in der Reihenfolge und den Abschnitten aus KURSE.md', () => {
    expect(byEar?.core).toBe(true);
    expect(units.map((u) => `${String(u.section)} ${u.title} ${u.exercise}`)).toEqual([
      '1 Einen Ton nachspielen byEar.melody',
      '1 Drei-Ton-Motive byEar.melody',
      '2 Melodien im Fünftonraum byEar.melody',
      '2 Volkslied-Anfänge byEar.melody',
      '2 Melodien in Dur byEar.melody',
      '3 Grundtöne im Bass byEar.bass',
      '3 Begleiten mit I, IV, V byEar.chords',
      '3 Pop-Folgen byEar.chords',
      '3 Moll-Melodien byEar.melody',
      '4 Melodie und Akkorde byEar.melody',
      '4 Transponieren byEar.melody',
      '4 Ganze Volkslieder byEar.melody',
      '5 ii–V–I mit Voicings byEar.chords',
      '5 Lead Sheet nach Gehör byEar.melody',
      '6 Melodien in allen Tonarten byEar.melody',
      '6 Pop-Bass byEar.bass',
      '6 Ganze Lieder begleiten byEar.chords',
      '6 Lieder in Moll begleiten byEar.chords',
      '6 Beide Hände: lange Lieder byEar.melody',
      '6 Transponieren in jede Tonart byEar.melody',
      '6 Meisterrunde byEar.melody',
    ]);
    expect(units[1]?.requires).toEqual([{ course: 'degrees', unit: 'dreiklangstoene' }]);
    expect(units[2]?.params).toEqual({ keys: 3 });
    const harmony = COURSES.find((c) => c.id === 'harmony');
    const harmonyAt = (n: number) => harmony?.units[n - 1]?.slug;
    expect(units[5]?.requires).toEqual([{ course: 'harmony', unit: harmonyAt(4) }]);
    expect(units[7]?.requires).toEqual([{ course: 'harmony', unit: harmonyAt(9) }]);
    expect(units[12]?.requires).toEqual([{ course: 'harmony', unit: harmonyAt(20) }]);
    expect(byEar?.jump).toEqual({ questions: 10, replays: 3 });
  });

  it('der Meilenstein von Einheit 3 mischt alle Längen', () => {
    const lessons = buildLessons(units, 2, exerciseLogic);
    expect(lessons.at(-1)?.items).toEqual(
      expect.arrayContaining(['bymel:penta:4', 'bymel:penta:5', 'bymel:penta:6']),
    );
  });

  it('neue Einheiten führen Lieder, Bass, Akkorde, zwei Hände und Lead Sheet ein', () => {
    const items = (i: number) => units[i]?.newItems ?? [];
    expect(items(3).every((k) => k.startsWith('bymel:song:'))).toBe(true);
    expect(items(3).length).toBeGreaterThanOrEqual(10);
    expect(items(5).every((k) => k.startsWith('bybass:'))).toBe(true);
    expect(items(6)).toContain('bychords:prog:basic');
    expect(items(9).every((k) => k.startsWith('bymel:hands:'))).toBe(true);
    expect(items(11).every((k) => k.startsWith('bymel:songfull:'))).toBe(true);
    expect(items(13)).toContain('bymel:lead:4');
    // Lange Aufgaben: weniger Fragen, dafür mehr Wiederholungen im Meilenstein.
    for (const i of [6, 9, 11, 13]) {
      expect(units[i]?.milestoneReplays ?? 1).toBeGreaterThanOrEqual(3);
    }
  });

  it('jede Lektion lässt sich bauen und jede Frage auflösen', () => {
    units.forEach((unit, index) => {
      const lessons = buildLessons(units, index, exerciseLogic);
      expect(lessons.length, unit.slug).toBeGreaterThanOrEqual(4);
      expect(lessons.at(-1)?.kind, unit.slug).toBe('milestone');
      const logic = exerciseLogic(unit.exercise);
      for (const lesson of lessons) {
        for (const item of lesson.items) {
          expect(logic.isItem(item), `${unit.slug}: ${item}`).toBe(true);
          const q = logic.example(item);
          expect(logic.evaluate(q, logic.solution(q)).correct, `${unit.slug}: ${item}`).toBe(true);
        }
      }
    });
  });
});

describe('Kurs aus Phase 7', () => {
  it('Rhythmus: alle 33 Einheiten in der Reihenfolge und den Abschnitten aus KURSE.md', () => {
    const rhythm = COURSES.find((c) => c.id === 'rhythm');
    expect(rhythm?.units.map((u) => `${String(u.section)} ${u.title}`)).toEqual([
      '1 Den Puls finden',
      '1 Viertel und Halbe',
      '1 Achtel',
      '2 Pausen',
      '2 2/4, 3/4 oder 4/4?',
      '2 Punktierte Viertel',
      '2 Sechzehntel',
      '2 Achtel und Sechzehntel',
      '3 Punktierte Achtel',
      '3 Synkopen',
      '3 Überbindungen',
      '3 Achteltriolen',
      '3 6/8 oder 3/4?',
      '3 Tempo schätzen',
      '3 Swing oder gerade?',
      '4 Viertel- und Sechzehnteltriolen',
      '4 9/8 und 12/8',
      '4 5/4 und 5/8',
      '4 7/8, 9/8, 11/8',
      '4 Tempo-Gedächtnis',
      '4 Unterteilung erkennen',
      '4 Timing-Präzision',
      '4 Polyrhythmen 3:2 und 4:3',
      '5 Quintolen und Septolen',
      '5 5:4, 5:3, 7:4',
      '5 Rhythmusdiktat: 4 Takte',
      '6 Diktat in 9/8 und 12/8',
      '6 Diktat in ungeraden Takten',
      '6 Alle Taktarten ohne Betonung',
      '6 Tempo ganz genau',
      '6 Tempo-Gedächtnis fein',
      '6 Alle Polyrhythmen tappen',
      '6 Meisterrunde',
    ]);
    const exercises = new Set(rhythm?.units.map((u) => u.exercise));
    expect([...exercises].sort()).toEqual([
      'rhythm.dictation',
      'rhythm.meter',
      'rhythm.polyrhythm',
      'rhythm.subdivision',
      'rhythm.swing',
      'rhythm.tempo',
      'rhythm.tempoMemory',
      'rhythm.timing',
    ]);
  });
});

describe('Kurs aus Phase 8', () => {
  it('Melodiediktat: alle 21 Einheiten aus KURSE.md 3.11 mit ihren Voraussetzungen', () => {
    const melody = COURSES.find((c) => c.id === 'melody');
    expect(melody?.units.map((u) => `${String(u.section)} ${u.title}`)).toEqual([
      '2 Drei Töne',
      '2 Der Fünftonraum',
      '2 Dreiklangssprünge',
      '2 Die ganze Tonleiter',
      '3 Nur Rhythmus',
      '3 Tonhöhe und Rhythmus',
      '3 Andere Tonarten',
      '3 Moll',
      '4 Vier Takte',
      '4 Große Sprünge',
      '4 Basslinien',
      '4 Auftakt und Punktierungen',
      '5 Chromatische Wechselnoten',
      '5 Modulierende Melodien',
      '5 Zweistimmig',
      '5 Acht Takte',
      '6 Alle Tonarten',
      '6 Moll mit Chromatik',
      '6 Lange Basslinien',
      '6 Zweistimmig: vier Takte',
      '6 Meisterrunde',
    ]);
    const requires = Object.fromEntries(
      (melody?.units ?? []).map((u) => [u.slug, (u.requires ?? []).map((r) => r.unit)]),
    );
    expect(requires['drei-toene']).toEqual(['violinschluessel', 'fuenftonraum']);
    expect(requires['nur-rhythmus']).toEqual(['pausen']);
    expect(requires['andere-tonarten']).toEqual(['quintenzirkel']);
    expect(requires.basslinien).toEqual(['bassschluessel']);
    // Diktate: Wiederholungen im Meilenstein wie in der Prüfung, kurzer Springen-Test.
    const units = melody?.units ?? [];
    const last = buildLessons(units, units.length - 1, exerciseLogic).at(-1);
    expect(last?.maxReplays).toBe(6);
    expect(melody?.jump).toEqual({ questions: 8, replays: 3 });
    for (const unit of units) expect(unit.milestoneReplays).toBeGreaterThanOrEqual(3);
  });
});

describe('Kurs aus Phase 9: Singen', () => {
  const course = COURSES.find((c) => c.id === 'singing');
  const units = course?.units ?? [];

  it('22 Einheiten aus KURSE.md 3.12, ein Kernkurs ohne Tempo-Lektionen', () => {
    expect(course?.core).toBe(true);
    expect(units).toHaveLength(22);
    expect(units.map((u) => u.section)).toEqual([
      1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6,
    ]);
    expect(units.map((u) => u.exercise)).toEqual([
      'sing.match',
      'sing.match',
      'sing.match',
      'sing.interval',
      'sing.interval',
      'sing.interval',
      'sing.scaleTriad',
      'chord.singTones',
      'sing.scaleTriad',
      'sing.sightReading',
      'sing.sightReading',
      'sing.sightReading',
      'sing.lowerVoice',
      'sing.sightReading',
      'sing.sightReading',
      'sing.interval',
      'chord.singTones',
      'sing.scaleTriad',
      'sing.sightReading',
      'sing.lowerVoice',
      'sing.sightReading',
      'sing.sightReading',
    ]);
    expect(units[0]?.measurement).toBe('voiceRange');
    units.forEach((unit, index) => {
      for (const lesson of buildLessons(units, index, exerciseLogic)) {
        expect(lesson.tempo, `${unit.slug}: ${lesson.title}`).toBe(false);
        expect(lesson.kind).not.toBe('tempo');
      }
    });
  });

  it('„Einen Ton treffen“ blendet die Zielanzeige nach der ersten Lektion aus', () => {
    const index = units.findIndex((u) => u.slug === 'ton-treffen');
    const lessons = buildLessons(units, index, exerciseLogic);
    expect(lessons[0]?.params?.guide).toBeUndefined();
    expect(lessons.slice(1).every((l) => l.params?.guide === false)).toBe(true);
  });

  it('jede Gesangsübung kommt im Kurs vor, alle Intervalle und Vom-Blatt-Stufen auch', () => {
    const items = new Set(units.flatMap((u) => u.newItems));
    for (const id of ['sing.interval', 'sing.sightReading', 'sing.lowerVoice', 'chord.singTones']) {
      for (const item of exerciseLogic(id).allItems()) expect(items.has(item), item).toBe(true);
    }
  });
});

describe('Kurs aus Phase 11: Mehrstimmiges Hören', () => {
  const course = COURSES.find((c) => c.id === 'polyphony');
  const units = course?.units ?? [];

  it('12 Einheiten aus KURSE.md 3.13, ein Zusatzkurs', () => {
    expect(course?.core).toBe(false);
    expect(units.map((u) => [u.title, u.section, u.exercise])).toEqual([
      ['Wie viele Töne? (2–3)', 3, 'poly.count'],
      ['Wie bewegen sich die Stimmen?', 3, 'poly.motion'],
      ['Wie viele Töne? (4–6)', 4, 'poly.count'],
      ['Welche Stimme bewegt sich?', 4, 'poly.whichVoice'],
      ['Die Mittelstimme', 4, 'poly.middleVoice'],
      ['Außenstimmen im Satz', 5, 'poly.whichVoice'],
      ['Zweistimmige Sätze', 5, 'poly.motion'],
      ['Lange zweistimmige Sätze', 6, 'poly.motion'],
      ['Töne zählen in allen Klangfarben', 6, 'poly.count'],
      ['Vier Stimmen in allen Klangfarben', 6, 'poly.whichVoice'],
      ['Die Mittelstimme in allen Klangfarben', 6, 'poly.middleVoice'],
      ['Meisterrunde', 6, 'poly.motion'],
    ]);
    const items = new Set(units.flatMap((u) => u.newItems));
    for (const id of ['poly.count', 'poly.motion', 'poly.whichVoice', 'poly.middleVoice']) {
      for (const item of exerciseLogic(id).allItems()) expect(items.has(item), item).toBe(true);
    }
  });

  it('„Außenstimmen im Satz“ fragt nur Sopran und Bass, mit bewegter Mittelstimme', () => {
    const index = units.findIndex((u) => u.slug === 'aussenstimmen');
    for (const lesson of buildLessons(units, index, exerciseLogic)) {
      expect([...lesson.items].sort()).toEqual(['voice:b', 'voice:s']);
      expect(lesson.params?.inner).toBe('move');
    }
  });

  it('„Welche Stimme“ stellt zuerst die Außen-, dann die Mittelstimmen vor', () => {
    const index = units.findIndex((u) => u.slug === 'welche-stimme');
    const intro = buildLessons(units, index, exerciseLogic).filter((l) => l.kind === 'intro');
    expect(intro).toHaveLength(2);
    expect(intro.map((l) => [...l.items].sort())).toEqual([
      ['voice:b', 'voice:s'],
      ['voice:a', 'voice:t'],
    ]);
    expect(intro.every((l) => l.hearing.length > 0)).toBe(true);
  });
});

describe('Kurs aus Phase 11: Tontechnisches Hören', () => {
  const course = COURSES.find((c) => c.id === 'engineering');
  const units = course?.units ?? [];
  const lessonsOf = (slug: string) =>
    buildLessons(
      units,
      units.findIndex((u) => u.slug === slug),
      exerciseLogic,
    );
  const configOf = (lesson: LessonSpec) => {
    const config = toSession(lesson, 1, 1).parts[0]?.config;
    if (!config) throw new Error('Config fehlt');
    return config;
  };

  it('14 Einheiten aus KURSE.md 3.14, ein Zusatzkurs', () => {
    expect(course?.core).toBe(false);
    expect(units.map((u) => [u.title, u.section, u.exercise])).toEqual([
      ['Lauter oder leiser?', 2, 'eng.level'],
      ['Links, Mitte, rechts', 2, 'eng.pan'],
      ['Feine Pegel', 3, 'eng.level'],
      ['EQ: Oktavbänder (Rauschen)', 3, 'eng.eq'],
      ['EQ: Oktavbänder (Musik)', 3, 'eng.eq'],
      ['EQ: Absenkungen', 4, 'eng.eq'],
      ['Hall', 4, 'eng.reverb'],
      ['Kompression', 4, 'eng.compression'],
      ['Terzbänder', 5, 'eng.eq'],
      ['Verzerrung und Mix', 5, 'eng.distortion'],
      ['Terzbänder in Musik', 6, 'eng.eq'],
      ['Terzband-Absenkungen', 6, 'eng.eq'],
      ['Kleine EQ-Änderungen', 6, 'eng.eq'],
      ['Meisterrunde', 6, 'eng.distortion'],
    ]);
    // Alles wird gelernt, seit Abschnitt 6 auch die abgesenkten Terzbänder (D-128).
    const items = new Set(units.flatMap((u) => [...u.newItems, ...(u.pool ?? [])]));
    for (const id of [
      'eng.level',
      'eng.pan',
      'eng.eq',
      'eng.reverb',
      'eng.compression',
      'eng.distortion',
    ]) {
      for (const item of exerciseLogic(id).allItems()) expect(items.has(item), item).toBe(true);
    }
  });

  it('EQ: Kennenlernen in kleinen Gruppen, nur deren Bänder stehen zur Wahl', () => {
    const intro = lessonsOf('eq-oktaven-rauschen').filter((l) => l.kind === 'intro');
    expect(intro.map((l) => l.items)).toEqual([
      ['eq:oct:125:up', 'eq:oct:1000:up', 'eq:oct:8000:up'],
      ['eq:oct:250:up', 'eq:oct:500:up'],
      ['eq:oct:2000:up', 'eq:oct:4000:up'],
      ['eq:oct:63:up', 'eq:oct:16000:up'],
    ]);
    const logic = exerciseLogic('eng.eq');
    const first = intro[0];
    if (!first) throw new Error('Lektion fehlt');
    const q = logic.generate(configOf(first), createRng(3));
    expect(logic.choices(configOf(first), q)).toEqual(first.items);
  });

  it('Quellen je Einheit: Rauschen, Loop, gemischt', () => {
    const source = (slug: string) => units.find((u) => u.slug === slug)?.params?.source;
    expect(source('eq-oktaven-rauschen')).toBe('noise');
    expect(source('eq-oktaven-musik')).toBe('loop');
    expect(source('eq-absenkungen')).toBe('mixed');
    const logic = exerciseLogic('eng.eq');
    for (const lesson of lessonsOf('eq-oktaven-musik')) {
      const q = logic.generate(configOf(lesson), createRng(5)) as unknown as { task: AbTask };
      expect(q.task.source.kind).toBe('loop');
    }
  });

  it('Terzbänder: höchstens sechs benachbarte Bänder zur Auswahl, Lösung überall möglich', () => {
    const logic = exerciseLogic('eng.eq');
    const mix = lessonsOf('terzbaender').find((l) => l.kind === 'mix');
    if (!mix) throw new Error('Lektion fehlt');
    const config = configOf(mix);
    const rng = createRng(11);
    const positions = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const q = logic.generate(config, rng, { target: 'eq:third:1000:up' });
      const choices = logic.choices(config, q);
      expect(choices).toHaveLength(6);
      expect(choices).toContain('eq:third:1000:up');
      positions.add(choices.indexOf('eq:third:1000:up'));
    }
    expect(positions.size).toBe(6);
  });
});

describe('Kurs aus Phase 12: Prüfungsvorbereitung', () => {
  const course = COURSES.find((c) => c.id === EXAM_PREP_ID);
  if (!course) throw new Error('Kurs fehlt');

  it('10 Einheiten aus KURSE.md 3.15, ein Kernkurs in Abschnitt 5', () => {
    expect(course.core).toBe(true);
    expect(course.units.map((u) => u.slug)).toEqual([
      'pruefungsformat',
      'intervalle-akkorde',
      'kadenzen-funktionen',
      'rhythmusdiktat',
      'melodiediktat',
      'akkorddiktat',
      'zweistimmig',
      'vom-blatt-singen',
      'generalprobe-klassik',
      'generalprobe-jazz',
    ]);
    expect(course.units.every((u) => u.section === 5 && u.exam)).toBe(true);
  });

  it('erscheint, wenn alle Kernkurse in Abschnitt 4 angekommen sind', () => {
    const refs = course.units[0]?.requires ?? [];
    expect(refs).toEqual(sectionFourRefs());
    const core = COURSES.filter((c) => c.core && c.id !== EXAM_PREP_ID);
    expect(refs.map((r) => r.course).sort()).toEqual(core.map((c) => c.id).sort());
    for (const ref of refs) {
      const units = COURSES.find((c) => c.id === ref.course)?.units ?? [];
      const index = units.findIndex((u) => u.slug === ref.unit);
      expect(units[index]?.section).toBeLessThanOrEqual(3);
      expect(units[index + 1]?.section ?? 4).toBeGreaterThanOrEqual(4);
    }
  });

  it('Probeläufe mit Rückmeldung, Prüfungen ohne; Generalproben prüfen das ganze Profil', () => {
    const units = course.units;
    units.forEach((unit, index) => {
      const lessons = buildLessons(units, index, exerciseLogic);
      for (const lesson of lessons) {
        expect(lesson.passAt).toBe(EXAM_UNIT_PASS);
        const trial = lesson.title.startsWith('Probelauf');
        expect(lesson.exam?.conditions, `${unit.slug}: ${lesson.title}`).toEqual(
          trial ? TRIAL_CONDITIONS : EXAM_CONDITIONS,
        );
      }
    });
    const classical = buildLessons(units, 8, exerciseLogic).at(-1);
    expect(classical?.exam?.parts.map((p) => p.id)).toEqual(CLASSICAL_EXAM.parts.map((p) => p.id));
    const jazz = buildLessons(units, 9, exerciseLogic).at(-1);
    expect(jazz?.exam?.profile).toBe('jazz');
    expect(jazz?.exam?.parts.map((p) => p.id)).toEqual(JAZZ_EXAM.parts.map((p) => p.id));
    // Die Hälften der Generalproben ergeben zusammen die ganze Prüfung.
    for (const at of [8, 9]) {
      const [first, second, full] = buildLessons(units, at, exerciseLogic);
      const halves = [...(first?.exam?.parts ?? []), ...(second?.exam?.parts ?? [])];
      expect(halves.map((p) => p.id).sort()).toEqual(full?.exam?.parts.map((p) => p.id).sort());
    }
  });

  it('Diktate mit vier und acht Takten, Vom-Blatt-Singen mit Vorbereitungszeit', () => {
    const units = course.units;
    const parts = units.flatMap((_, i) =>
      buildLessons(units, i, exerciseLogic).flatMap((l) => l.exam?.parts ?? []),
    );
    expect(parts.find((p) => p.id === 'rhythmusdiktat-8')?.params).toEqual({ bars: 8 });
    expect(parts.find((p) => p.id === 'melodiediktat-8')?.items).toEqual(['mdict:eight']);
    expect(parts.find((p) => p.id === 'zweistimmig')?.params).toEqual({ bars: 4 });
    expect(parts.find((p) => p.id === 'blattsingen')?.prepSeconds).toBe(60);
  });
});
