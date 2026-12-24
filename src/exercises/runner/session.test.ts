import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { intervalItem } from '../intervals/items';
import { absoluteItem } from '../pitch/absolute';
import { exerciseLogic } from '../registry';
import type { ExerciseConfig } from '../types';
import { hearingSequence, mostSimilar } from '@/learning/hearing';
import {
  advance,
  answerCurrent,
  createSession,
  currentSlot,
  dropExercise,
  median,
  NO_HELPS,
  planTargets,
  progress,
  spreadOut,
  streakAt,
  summarize,
  type SessionSpec,
  type SessionState,
} from './session';

const R8 = intervalItem('r8', 'up');
const R5 = intervalItem('r5', 'up');
const R4 = intervalItem('r4', 'up');

const config: ExerciseConfig = { items: [R8, R5], voices: ['piano'], register: 'normal' };

function spec(overrides: Partial<SessionSpec> = {}): SessionSpec {
  return {
    parts: [{ exercise: 'interval.identify', config }],
    count: 8,
    seed: 42,
    retryWrong: true,
    passAt: 0.8,
    tempo: false,
    rtGoalMs: null,
    maxReplays: null,
    allowSlower: true,
    ...overrides,
  };
}

/** Beantwortet die aktuelle Frage richtig oder falsch und geht weiter. */
function step(state: SessionState, right: boolean, rtMs = 1000): SessionState {
  const slot = currentSlot(state);
  if (!slot) throw new Error('keine Frage');
  const logic = exerciseLogic(slot.exercise);
  const solution = logic.solution(slot.q);
  const answer = right ? solution : solution === 'r8' ? 'r5' : 'r8';
  return advance(answerCurrent(state, exerciseLogic, answer, rtMs, NO_HELPS));
}

describe('planTargets', () => {
  it('fragt jede Karte mindestens einmal und hält die Anzahl ein', () => {
    const items = ['a', 'b', 'c', 'd'].map((item) => ({ item, weight: 1 }));
    const plan = planTargets(items, 10, createRng(1));
    expect(plan).toHaveLength(10);
    expect(new Set(plan)).toEqual(new Set(['a', 'b', 'c', 'd']));
  });

  it('bevorzugt schwerere Gewichte', () => {
    const plan = planTargets(
      [
        { item: 'neu', weight: 3 },
        { item: 'alt', weight: 1 },
      ],
      400,
      createRng(2),
    );
    const share = plan.filter((x) => x === 'neu').length / plan.length;
    expect(share).toBeGreaterThan(0.65);
    expect(share).toBeLessThan(0.85);
  });

  it('wählt bei wenigen Fragen ohne Doppelungen aus', () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map((item) => ({ item, weight: 1 }));
    const plan = planTargets(items, 3, createRng(3));
    expect(new Set(plan).size).toBe(3);
    expect(planTargets([], 5, createRng(1))).toEqual([]);
  });

  it('nimmt bei knappen Fragen jeden Teil mindestens einmal (D-138)', () => {
    // Teil 0 mit vielen Karten, Teil 1 mit einer seltenen Karte: Sie fehlt nie.
    const many = Array.from({ length: 30 }, (_, i) => ({
      item: `x${String(i)}`,
      weight: 1,
      group: 0,
    }));
    const items = [...many, { item: 'selten', weight: 1, group: 1 }];
    for (let seed = 1; seed <= 40; seed++) {
      const plan = planTargets(items, 5, createRng(seed));
      expect(plan).toHaveLength(5);
      expect(plan).toContain('selten');
      expect(new Set(plan).size).toBe(5);
    }
  });

  it('ändert bei nur einem Teil nichts an der Auswahl', () => {
    const plain = ['a', 'b', 'c', 'd', 'e'].map((item) => ({ item, weight: 1 }));
    const grouped = plain.map((i) => ({ ...i, group: 0 }));
    expect(planTargets(grouped, 3, createRng(9))).toEqual(planTargets(plain, 3, createRng(9)));
  });

  it('vermeidet gleiche Karten direkt hintereinander', () => {
    expect(spreadOut(['a', 'a', 'b', 'b'])).toEqual(['a', 'b', 'a', 'b']);
    expect(spreadOut(['a', 'a', 'a'])).toEqual(['a', 'a', 'a']);
  });
});

describe('Sitzung', () => {
  it('erzeugt Fragen deterministisch aus dem Seed', () => {
    const a = createSession(spec(), exerciseLogic);
    const b = createSession(spec(), exerciseLogic);
    expect(a.slots).toEqual(b.slots);
    expect(a.slots).toHaveLength(8);
    expect(a.phase).toBe('question');
  });

  it('besteht mit allen richtigen Antworten', () => {
    let state = createSession(spec(), exerciseLogic);
    while (state.phase !== 'done') state = step(state, true);
    const summary = summarize(state);
    expect(summary).toMatchObject({
      answered: 8,
      correct: 8,
      accuracy: 1,
      passed: true,
      retries: 0,
    });
    expect(summary.medianRtMs).toBe(1000);
  });

  it('stellt falsche Fragen 3–5 Fragen später noch einmal, aber nur einmal', () => {
    let state = createSession(spec(), exerciseLogic);
    const firstItem = currentSlot(state)?.q.item;
    state = step(state, false);
    expect(state.slots).toHaveLength(9);
    const retryIndex = state.slots.findIndex((s) => s.retryOf === 0);
    expect(retryIndex).toBeGreaterThanOrEqual(4);
    expect(retryIndex).toBeLessThanOrEqual(6);
    expect(state.slots[retryIndex]?.q.item).toBe(firstItem);

    // Auch die Wiederholung falsch beantworten: keine weitere Wiederholung.
    while (state.phase !== 'done') state = step(state, state.pos !== retryIndex);
    expect(state.slots).toHaveLength(9);
    const summary = summarize(state);
    expect(summary).toMatchObject({ answered: 8, correct: 7, retries: 1, retriesCorrect: 0 });
    expect(summary.accuracy).toBeCloseTo(7 / 8);
    expect(summary.passed).toBe(true);
    expect(progress(state)).toEqual({ done: 9, total: 9 });
  });

  it('zählt Serien richtiger Antworten in Antwortreihenfolge', () => {
    let state = createSession(spec(), exerciseLogic);
    const pattern = [true, true, true, false, true, true];
    const streaks: number[] = [];
    for (const right of pattern) {
      const slot = currentSlot(state);
      if (!slot) throw new Error('keine Frage');
      const logic = exerciseLogic(slot.exercise);
      const solution = logic.solution(slot.q);
      state = answerCurrent(
        state,
        exerciseLogic,
        right ? solution : solution === 'r8' ? 'r5' : 'r8',
        1000,
        NO_HELPS,
      );
      // Während der Rückmeldung zählt die gerade beantwortete Frage mit.
      streaks.push(streakAt(state));
      state = advance(state);
    }
    expect(streaks).toEqual([1, 2, 3, 0, 1, 2]);
    while (state.phase !== 'done') state = step(state, true);
    // Nach dem Fehler: 2 + Rest bis zum Ende (einschließlich der richtig beantworteten Wiederholung).
    const summary = summarize(state);
    expect(summary.bestStreak).toBe(state.slots.length - 4);
    expect(summary.bestStreak).toBeGreaterThan(3);
  });

  it('beste Serie ist 0 ohne richtige Antwort', () => {
    let state = createSession(spec({ retryWrong: false }), exerciseLogic);
    while (state.phase !== 'done') state = step(state, false);
    expect(summarize(state).bestStreak).toBe(0);
    expect(streakAt(state, state.slots.length - 1)).toBe(0);
  });

  it('fällt unter 80 % durch', () => {
    let state = createSession(spec({ retryWrong: false }), exerciseLogic);
    let i = 0;
    while (state.phase !== 'done') state = step(state, i++ >= 2);
    expect(summarize(state)).toMatchObject({ correct: 6, passed: false });
  });

  it('Tempo-Modus: besteht, wenn mindestens die Hälfte richtig und schnell ist', () => {
    let state = createSession(
      spec({ tempo: true, rtGoalMs: 1500, retryWrong: false }),
      exerciseLogic,
    );
    let i = 0;
    while (state.phase !== 'done') state = step(state, true, i++ < 4 ? 1000 : 4000);
    const summary = summarize(state);
    expect(summary).toMatchObject({ accuracy: 1, score: 1, fastCorrect: 4, tempoNeeded: 4 });
    expect(summary.fastShare).toBeCloseTo(4 / 8);
    expect(summary.passed).toBe(true);
  });

  it('Tempo-Modus: 100 % richtig, aber zu langsam, ist sichtbar das Tempo', () => {
    let state = createSession(
      spec({ tempo: true, rtGoalMs: 1500, retryWrong: false }),
      exerciseLogic,
    );
    let i = 0;
    while (state.phase !== 'done') state = step(state, true, i++ < 3 ? 1000 : 4000);
    const summary = summarize(state);
    // Das Ergebnis bleibt 100 %; nur das Tempo-Kriterium fehlt.
    expect(summary).toMatchObject({ accuracy: 1, score: 1, fastCorrect: 3, tempoNeeded: 4 });
    expect(summary.passed).toBe(false);
  });

  it('ohne Tempo-Ziel gibt es kein Tempo-Kriterium', () => {
    let state = createSession(spec(), exerciseLogic);
    while (state.phase !== 'done') state = step(state, true, 60_000);
    expect(summarize(state)).toMatchObject({ tempoNeeded: null, passed: true });
  });

  it('besteht nur vollständige Sitzungen', () => {
    let state = createSession(spec(), exerciseLogic);
    state = step(state, true);
    expect(summarize(state).passed).toBe(false);
  });

  it('ignoriert doppelte Antworten und Weiter ohne Antwort', () => {
    const state = createSession(spec(), exerciseLogic);
    expect(advance(state)).toBe(state);
    const answered = answerCurrent(state, exerciseLogic, 'r8', 500, NO_HELPS);
    expect(answerCurrent(answered, exerciseLogic, 'r5', 500, NO_HELPS)).toBe(answered);
  });

  it('mischt mehrere Übungen in einer Prüfung', () => {
    const state = createSession(
      spec({
        count: 12,
        parts: [
          { exercise: 'interval.identify', config },
          {
            exercise: 'interval.compare',
            config: { items: ['intcmp:far'], voices: ['piano'], register: 'normal' },
          },
        ],
      }),
      exerciseLogic,
    );
    const exercises = new Set(state.slots.map((s) => s.exercise));
    expect(exercises).toEqual(new Set(['interval.identify', 'interval.compare']));
  });

  it('lehnt Karten ab, die nicht zur Übung passen', () => {
    expect(() =>
      createSession(
        spec({
          parts: [
            {
              exercise: 'interval.compare',
              config: { items: [R8], voices: ['piano'], register: 'normal' },
            },
          ],
        }),
        exerciseLogic,
      ),
    ).toThrow();
  });
});

describe('median', () => {
  it('rechnet den Median', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
  });
});

describe('Hörphase', () => {
  const logic = exerciseLogic('interval.identify');
  const similarity = (a: string, b: string) => logic.similarity(a, b);

  it('spielt zwei neue Karten im Wechsel', () => {
    expect(hearingSequence([R8, R5], [], similarity)).toEqual([R8, R5, R8, R5]);
  });

  it('stellt eine einzelne neue Karte dem Ähnlichsten gegenüber', () => {
    const G3 = intervalItem('g3', 'up');
    expect(hearingSequence([R4], [R8, G3, R5], similarity)).toEqual([R4, R5, R4, R5]);
    expect(mostSimilar(R4, [R4], similarity)).toBeNull();
  });

  it('bildet bei drei neuen Karten ein Paar und einen Kontrast', () => {
    const seq = hearingSequence([R8, R5, R4], [], similarity);
    expect(seq).toHaveLength(8);
    expect(new Set(seq)).toEqual(new Set([R8, R5, R4]));
  });
});

describe('dropExercise (Tagestraining: Thema herausnehmen)', () => {
  const A0 = absoluteItem(0);
  const A7 = absoluteItem(7);
  const twoTopics = (): SessionSpec =>
    spec({
      parts: [
        { exercise: 'interval.identify', config },
        {
          exercise: 'pitch.absolute',
          config: { items: [A0, A7], voices: ['piano'], register: 'normal' },
        },
      ],
      sequence: [
        { item: R8, part: 0 },
        { item: A0, part: 1 },
        { item: R5, part: 0 },
        { item: A7, part: 1 },
        { item: R8, part: 0 },
      ],
      count: 5,
      passAt: 0,
    });

  it('nimmt die offene Frage und alle späteren dieser Übung heraus', () => {
    let state = createSession(twoTopics(), exerciseLogic);
    state = step(state, true);
    expect(currentSlot(state)?.exercise).toBe('pitch.absolute');
    state = dropExercise(state, 'pitch.absolute');
    expect(state.phase).toBe('question');
    expect(state.pos).toBe(1);
    expect(state.slots.map((s) => s.exercise)).toEqual([
      'interval.identify',
      'interval.identify',
      'interval.identify',
    ]);
    expect(state.spec.sequence).toHaveLength(3);
    while (state.phase !== 'done') state = step(state, true);
    const summary = summarize(state);
    expect(summary.answered).toBe(3);
    expect(progress(state)).toEqual({ done: 3, total: 3 });
  });

  it('nach einer Antwort bleibt die beantwortete Frage stehen', () => {
    let state = createSession(twoTopics(), exerciseLogic);
    state = step(state, true);
    const slot = currentSlot(state);
    if (!slot) throw new Error('keine Frage');
    const solution = exerciseLogic(slot.exercise).solution(slot.q);
    state = answerCurrent(state, exerciseLogic, solution, 900, NO_HELPS);
    state = dropExercise(state, 'pitch.absolute');
    expect(state.phase).toBe('feedback');
    expect(state.slots.map((s) => s.exercise)).toEqual([
      'interval.identify',
      'pitch.absolute',
      'interval.identify',
      'interval.identify',
    ]);
    state = advance(state);
    expect(currentSlot(state)?.exercise).toBe('interval.identify');
  });

  it('endet, wenn nichts mehr übrig ist, und ändert sonst nichts', () => {
    let state = createSession(twoTopics(), exerciseLogic);
    expect(dropExercise(state, 'chord.quality')).toBe(state);
    state = dropExercise(dropExercise(state, 'pitch.absolute'), 'interval.identify');
    expect(state.phase).toBe('done');
    expect(state.slots).toHaveLength(0);
  });
});
