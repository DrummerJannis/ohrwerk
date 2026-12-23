import { describe, expect, it } from 'vitest';
import { intervalItem } from '../intervals/items';
import { exerciseLogic } from '../registry';
import type { ExerciseConfig } from '../types';
import { collectMistakes } from './mistakes';
import {
  advance,
  answerCurrent,
  createSession,
  currentSlot,
  NO_HELPS,
  type SessionSpec,
  type SessionState,
} from './session';

const config: ExerciseConfig = {
  items: [intervalItem('r8', 'up'), intervalItem('r5', 'up')],
  voices: ['piano'],
  register: 'normal',
};

const spec: SessionSpec = {
  parts: [{ exercise: 'interval.identify', config }],
  count: 8,
  seed: 7,
  retryWrong: true,
  passAt: 0.8,
  tempo: false,
  rtGoalMs: null,
  maxReplays: null,
  allowSlower: true,
};

function step(state: SessionState, right: boolean): SessionState {
  const slot = currentSlot(state);
  if (!slot) throw new Error('keine Frage');
  const solution = exerciseLogic(slot.exercise).solution(slot.q);
  const answer = right ? solution : solution === 'r8' ? 'r5' : 'r8';
  return advance(answerCurrent(state, exerciseLogic, answer, 1000, NO_HELPS));
}

/** Spielt die Sitzung durch: `wrongAt` sind die Positionen, die falsch beantwortet werden. */
function play(wrongAt: ReadonlySet<number>, retriesRight: boolean): SessionState {
  let state = createSession(spec, exerciseLogic);
  for (let guard = 0; state.phase !== 'done' && guard < 50; guard++) {
    const slot = currentSlot(state);
    const right = slot?.retryOf !== null ? retriesRight : !wrongAt.has(state.pos);
    state = step(state, right);
  }
  return state;
}

describe('collectMistakes', () => {
  it('ist leer, wenn alles richtig war', () => {
    expect(collectMistakes(play(new Set(), true))).toEqual([]);
  });

  it('nimmt jede falsche Karte einmal und merkt, ob die Wiederholung klappte', () => {
    const state = play(new Set([0]), true);
    const mistakes = collectMistakes(state);
    expect(mistakes).toHaveLength(1);
    expect(mistakes[0]?.q.item).toBe(state.slots[0]?.q.item);
    expect(mistakes[0]?.fixed).toBe(true);
    expect(mistakes[0]?.answer).not.toBe(
      exerciseLogic('interval.identify').solution(state.slots[0]!.q),
    );
  });

  it('zeigt, wenn auch die Wiederholung falsch war', () => {
    const mistakes = collectMistakes(play(new Set([0]), false));
    expect(mistakes[0]?.fixed).toBe(false);
  });

  it('fasst gleiche Karten zusammen und hält die Höchstzahl ein', () => {
    const state = play(new Set([0, 1, 2, 3, 4, 5, 6, 7]), false);
    const mistakes = collectMistakes(state);
    // Nur zwei Karten in der Sitzung: höchstens zwei Einträge.
    expect(mistakes.length).toBeLessThanOrEqual(2);
    expect(new Set(mistakes.map((m) => m.q.item)).size).toBe(mistakes.length);
    expect(collectMistakes(state, 1)).toHaveLength(1);
  });
});
