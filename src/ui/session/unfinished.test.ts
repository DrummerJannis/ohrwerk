import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { COURSES } from '@/content/courses';
import { db } from '@/data/db';
import { recordAttempt, startSession } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import {
  advance,
  answerCurrent,
  createSession,
  currentSlot,
  NO_HELPS,
  type SessionState,
} from '@/exercises/runner/session';
import { lessonSessionSpec } from '@/learning/courses/session-spec';
import { availableUnits, unitLessons } from '@/ui/learn/catalog';
import {
  clearUnfinished,
  continueFrom,
  dailyKey,
  discardUnfinished,
  lessonKey,
  parseUnfinished,
  readUnfinished,
  resumable,
  resumePoint,
  saveUnfinished,
  UNFINISHED_MAX_AGE_MS,
  type UnfinishedInput,
  type UnfinishedPlace,
} from './unfinished';

const NOW = new Date(2026, 11, 14, 10, 0).getTime();
const BUILD = 'test-build';

/** Beantwortet die aktuelle Frage: mit der Lösung oder, bei Auswahlfragen, mit einer anderen Wahl. */
function answer(state: SessionState, wrong: boolean): SessionState {
  const slot = currentSlot(state);
  if (!slot) return state;
  const logic = exerciseLogic(slot.exercise);
  const solution: unknown = logic.solution(slot.q);
  let given = solution;
  const mode = logic.answerModeFor?.(slot.q) ?? logic.answerMode;
  const part = state.spec.parts[slot.part];
  if (wrong && mode === 'choice' && part) {
    const other = logic.choices(part.config, slot.q).find((choice) => choice !== solution);
    if (other !== undefined) given = other;
  }
  return answerCurrent(state, exerciseLogic, given, 1500, NO_HELPS);
}

function sessionFor(place: UnfinishedPlace, answers: number): SessionState {
  const course = COURSES.find((c) => c.id === place.courseId);
  if (!course) throw new Error('Kurs fehlt');
  const index = availableUnits(course).findIndex((u) => u.slug === place.unitSlug);
  const lesson = unitLessons(course, index).find((l) => l.id === place.lessonId);
  if (!lesson) throw new Error('Lektion fehlt');
  let state = createSession(lessonSessionSpec(lesson, 'piano', 11), exerciseLogic);
  for (let i = 0; i < answers; i++) {
    state = answer(state, i % 3 === 1);
    if (i < answers - 1) state = advance(state);
  }
  return state;
}

function firstPlace(): UnfinishedPlace {
  const course = COURSES[0];
  const unit = course ? availableUnits(course)[0] : undefined;
  const lesson = course && unit ? unitLessons(course, 0)[1] : undefined;
  if (!course || !unit || !lesson) throw new Error('Keine Lektion');
  return { courseId: course.id, unitSlug: unit.slug, lessonId: lesson.id };
}

function lessonRecord(state: SessionState, sessionId: number | null = 7): UnfinishedInput {
  const place = firstPlace();
  return { kind: 'lesson', key: lessonKey(place), place, sessionId, savedAt: NOW, state };
}

function raw(input: UnfinishedInput, build = BUILD): string {
  return JSON.stringify({ v: 1, build, ...input });
}

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
});

/** Kurse mit Lektionen, die weitergehen können (Prüfungen mit Zeitlimit setzen nicht fort). */
const RESUMABLE_COURSES = COURSES.filter((course) =>
  availableUnits(course).some((_, index) => unitLessons(course, index).some((l) => !l.exam)),
);

describe('Weitermachen: Jeder Stand übersteht das Speichern (D-163)', () => {
  it('prüft alle Kurse außer der reinen Prüfungsvorbereitung', () => {
    expect(COURSES.length - RESUMABLE_COURSES.length).toBeLessThanOrEqual(1);
  });

  it.each(RESUMABLE_COURSES.map((course) => [course.id, course] as const))(
    '%s: Fragen, Antworten und Bewertungen kommen unverändert zurück',
    (_, course) => {
      let lessons = 0;
      availableUnits(course).forEach((_, index) => {
        for (const lesson of unitLessons(course, index)) {
          if (lesson.exam) continue;
          lessons += 1;
          let state = createSession(lessonSessionSpec(lesson, 'piano', 101 + index), exerciseLogic);
          // Gut die Hälfte beantworten, ein Drittel davon falsch (mit Wiederholungen).
          const answers = Math.ceil(state.slots.length * 0.6);
          for (let i = 0; i < answers && state.phase !== 'done'; i++) {
            state = advance(answer(state, i % 3 === 1));
          }
          const restored = JSON.parse(JSON.stringify(state)) as SessionState;
          expect(restored, lesson.id).toEqual(state);
          restored.slots.forEach((slot, i) => {
            const logic = exerciseLogic(slot.exercise);
            const original = state.slots[i];
            if (!original) throw new Error('Frage fehlt');
            expect(logic.playback(slot.q)).toEqual(logic.playback(original.q));
            expect(logic.solution(slot.q)).toEqual(logic.solution(original.q));
            const result = restored.results[i];
            if (result) {
              expect(logic.evaluate(slot.q, result.answer)).toEqual(state.results[i]?.evaluation);
            }
          });
        }
      });
      expect(lessons).toBeGreaterThan(0);
    },
    30_000,
  );
});

describe('Weitermachen: Was weitergehen darf', () => {
  it('braucht mindestens eine Antwort und eine offene Frage', () => {
    const fresh = sessionFor(firstPlace(), 0);
    expect(resumable(fresh)).toBe(false);
    expect(resumable(sessionFor(firstPlace(), 1))).toBe(true);
    const done = { ...fresh, phase: 'done' as const, pos: fresh.slots.length };
    expect(resumable(done)).toBe(false);
  });

  it('nimmt einen frischen Stand derselben Version an', () => {
    const input = lessonRecord(sessionFor(firstPlace(), 3));
    const record = parseUnfinished(raw(input), 'lesson', NOW + 60_000, BUILD);
    expect(record?.key).toBe(input.key);
    expect(record?.state).toEqual(input.state);
  });

  it('verwirft andere Versionen, alte Stände und Unstimmiges', () => {
    const input = lessonRecord(sessionFor(firstPlace(), 3));
    const ok = raw(input);
    expect(parseUnfinished(ok, 'lesson', NOW, 'anderer-build')).toBeNull();
    expect(parseUnfinished(ok, 'lesson', NOW + UNFINISHED_MAX_AGE_MS, BUILD)).toBeNull();
    expect(parseUnfinished(ok, 'lesson', NOW + UNFINISHED_MAX_AGE_MS - 1, BUILD)).not.toBeNull();
    expect(parseUnfinished(ok, 'lesson', NOW - 60 * 60_000, BUILD)).toBeNull();
    expect(parseUnfinished(ok, 'daily', NOW, BUILD)).toBeNull();
    expect(parseUnfinished('{kaputt', 'lesson', NOW, BUILD)).toBeNull();
    expect(parseUnfinished(raw({ ...input, key: 'x/y/z' }), 'lesson', NOW, BUILD)).toBeNull();
    expect(
      parseUnfinished(raw({ ...input, state: sessionFor(firstPlace(), 0) }), 'lesson', NOW, BUILD),
    ).toBeNull();

    // Eine Übung, die diese Version nicht kennt.
    const state = structuredClone(input.state);
    const slot = state.slots[0];
    if (!slot) throw new Error('Frage fehlt');
    slot.q = { ...slot.q, item: 'gibt-es-nicht' };
    expect(parseUnfinished(raw({ ...input, state }), 'lesson', NOW, BUILD)).toBeNull();
  });

  it('setzt das Tagestraining nur am selben Tag fort', () => {
    const input: UnfinishedInput = {
      ...lessonRecord(sessionFor(firstPlace(), 2)),
      kind: 'daily',
      key: dailyKey(NOW),
      place: null,
    };
    expect(parseUnfinished(raw(input), 'daily', NOW + 60 * 60_000, BUILD)).not.toBeNull();
    const nextMorning = new Date(2026, 11, 15, 7, 0).getTime();
    expect(parseUnfinished(raw(input), 'daily', nextMorning, BUILD)).toBeNull();
  });

  it('geht nach der Rückmeldung bei der nächsten Frage weiter', () => {
    const state = sessionFor(firstPlace(), 3);
    expect(state.phase).toBe('feedback');
    const next = continueFrom(state);
    expect(next.phase).toBe('question');
    expect(next.pos).toBe(state.pos + 1);
    expect(continueFrom(next)).toBe(next);

    const point = resumePoint({ v: 1, build: BUILD, ...lessonRecord(state) });
    const answered = state.results.filter((r) => r !== null).length;
    expect(point).toMatchObject({ answered, next: answered + 1, complete: false });
    expect(point.total).toBe(next.slots.length);
  });

  it('zeigt gleich das Ergebnis, wenn schon alles beantwortet war', () => {
    let state = createSession(
      { ...sessionFor(firstPlace(), 0).spec, retryWrong: false },
      exerciseLogic,
    );
    while (state.phase !== 'done') {
      state = answer(state, false);
      if (state.pos === state.slots.length - 1) break;
      state = advance(state);
    }
    const point = resumePoint({ v: 1, build: BUILD, ...lessonRecord(state) });
    expect(point.complete).toBe(true);
    expect(point.answered).toBe(state.slots.length);
  });
});

describe('Weitermachen: Speichern und Vergessen', () => {
  it('liest den gespeicherten Stand und vergisst ihn nur für die eigene Sitzung', () => {
    const input = lessonRecord(sessionFor(firstPlace(), 2));
    saveUnfinished(input);
    expect(readUnfinished('lesson', NOW)?.key).toBe(input.key);
    expect(readUnfinished('daily', NOW)).toBeNull();

    clearUnfinished('lesson', 'andere/lektion/1');
    expect(readUnfinished('lesson', NOW)).not.toBeNull();
    clearUnfinished('lesson', input.key);
    expect(readUnfinished('lesson', NOW)).toBeNull();
  });

  it('schließt beim Verwerfen und Ersetzen die unterbrochene Sitzung ab', async () => {
    const first = await startSession({ type: 'lesson' }, NOW - 120_000);
    await recordAttempt({
      at: NOW - 60_000,
      sessionId: first,
      exercise: 'interval.identify',
      item: 'interval:r5:up',
      question: { item: 'interval:r5:up', voice: 'piano' },
      answer: 'r5',
      correct: true,
      score: 1,
      rtMs: 900,
      helps: NO_HELPS,
      confusion: null,
      retry: false,
    });
    const state = sessionFor(firstPlace(), 2);
    saveUnfinished(lessonRecord(state, first));

    // Eine andere Lektion übernimmt den Platz: Die alte Sitzung wird nachgetragen.
    const second = await startSession({ type: 'lesson' }, NOW);
    saveUnfinished(lessonRecord(state, second), true);
    await expect.poll(async () => (await db.sessions.get(first))?.endedAt).toBe(NOW - 60_000);
    expect((await db.sessions.get(second))?.endedAt).toBeNull();

    discardUnfinished('lesson');
    expect(readUnfinished('lesson', NOW)).toBeNull();
    await expect.poll(async () => (await db.sessions.get(second))?.endedAt).toBe(NOW);
  });
});
