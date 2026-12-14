import { describe, expect, it } from 'vitest';
import { INTERVALS } from '@/theory/intervals';
import {
  DEFAULT_PRACTICE,
  MIXED_VOICES,
  PRACTICE_EXERCISES,
  practiceIntervalChoices,
  practiceProblem,
  practiceSessionSpec,
  practiceVoices,
  sanitizePracticeConfig,
  type PracticeConfig,
} from './practice';
import { exerciseLogic } from './registry';
import { advance, answerCurrent, createSession, currentSlot, NO_HELPS } from './runner/session';

const ALL = INTERVALS.map((i) => i.id);

function config(overrides: Partial<PracticeConfig> = {}): PracticeConfig {
  return { ...DEFAULT_PRACTICE, ...overrides };
}

describe('Freies Üben', () => {
  it('liest gespeicherte Einstellungen robust ein', () => {
    expect(sanitizePracticeConfig(null)).toEqual(DEFAULT_PRACTICE);
    expect(sanitizePracticeConfig({ exercise: 'quatsch', count: 7 })).toEqual(DEFAULT_PRACTICE);
    const parsed = sanitizePracticeConfig({
      exercise: 'interval.chain',
      intervals: ['r5', 'x', 'k2', 'r5'],
      directions: ['down', 'seitwärts'],
      levels: ['close'],
      chainLengths: [6, 9],
      voice: 'organ',
      register: 'wide',
      count: 30,
    });
    expect(parsed).toEqual({
      exercise: 'interval.chain',
      intervals: ['k2', 'r5'],
      directions: ['down'],
      levels: ['close'],
      chainLengths: [6],
      voice: 'organ',
      register: 'wide',
      count: 30,
    });
  });

  it('meldet fehlende Angaben passend zur Übung', () => {
    expect(practiceProblem(config())).toBeNull();
    expect(practiceProblem(config({ intervals: ['r5'] }))).toBe('needTwo');
    expect(practiceProblem(config({ directions: [] }))).toBe('needTwo');
    expect(practiceProblem(config({ exercise: 'interval.play', intervals: ['r5'] }))).toBeNull();
    // Harmonisch gibt es beim Nachspielen nicht.
    expect(practiceProblem(config({ exercise: 'interval.play', directions: ['harmonic'] }))).toBe(
      'needOne',
    );
    expect(practiceProblem(config({ exercise: 'interval.compare', levels: [] }))).toBe('needLevel');
    expect(practiceProblem(config({ exercise: 'interval.chain', chainLengths: [] }))).toBe(
      'needLength',
    );
    // Prime und Dezimen zählen bei Ketten nicht mit.
    expect(practiceProblem(config({ exercise: 'interval.chain', intervals: ['r1', 'k9'] }))).toBe(
      'needTwo',
    );
    expect(() => practiceSessionSpec(config({ intervals: [] }), 'piano', 1)).toThrow();
  });

  it('bietet beim Nachspielen und bei Ketten nur Schritte bis zur Oktave an', () => {
    expect(practiceIntervalChoices('interval.identify', ALL)).toEqual(ALL);
    const steps = practiceIntervalChoices('interval.play', ALL);
    expect(steps).not.toContain('r1');
    expect(steps).not.toContain('k9');
    expect(steps).toContain('r8');
  });

  it('wählt Klangfarben nach Einstellung', () => {
    expect(practiceVoices('default', 'epiano')).toEqual(['epiano']);
    expect(practiceVoices('mixed', 'piano')).toEqual(MIXED_VOICES);
    expect(practiceVoices('organ', 'piano')).toEqual(['organ']);
  });

  it.each(PRACTICE_EXERCISES)('%s: baut lauffähige Sitzungen in allen Richtungen', (exercise) => {
    const variants: Partial<PracticeConfig>[] = [
      { directions: ['up'] },
      { directions: ['down'] },
      { directions: ['up', 'down', 'harmonic'] },
      { directions: ['harmonic', 'up'], register: 'wide', voice: 'mixed' },
    ];
    for (const variant of variants) {
      const c = config({
        exercise,
        intervals: ['k2', 'k3', 'r5', 'k6', 'r8'],
        levels: ['far', 'close'],
        chainLengths: [3, 6],
        count: 10,
        ...variant,
      });
      if (practiceProblem(c)) continue;
      const spec = practiceSessionSpec(c, 'piano', 99);
      let state = createSession(spec, exerciseLogic);
      expect(state.slots).toHaveLength(10);
      while (state.phase !== 'done') {
        const slot = currentSlot(state);
        if (!slot) break;
        const logic = exerciseLogic(slot.exercise);
        state = answerCurrent(state, exerciseLogic, logic.solution(slot.q), 500, NO_HELPS);
        expect(state.results[state.pos]?.evaluation.correct).toBe(true);
        state = advance(state);
      }
    }
  });

  it('übergibt Richtung und Intervalle als Parameter', () => {
    const chain = practiceSessionSpec(
      config({ exercise: 'interval.chain', directions: ['down'] }),
      'piano',
      1,
    );
    expect(chain.parts[0]?.config.params).toEqual({
      intervals: ['g3', 'r4', 'r5', 'r8'],
      directions: 'down',
    });
    const compare = practiceSessionSpec(
      config({ exercise: 'interval.compare', directions: ['up', 'harmonic'] }),
      'piano',
      1,
    );
    expect(compare.parts[0]?.config.params).toEqual({ direction: 'mixed' });
  });
});
