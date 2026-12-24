import { describe, expect, it } from 'vitest';
import { render } from '@/audio/plan';
import { judgeDecision } from '@/learning/certainty';
import { createRng } from '@/generators/rng';
import { intervalDef } from '@/theory/intervals';
import { accidentalCount, midiOf } from '@/theory/pitch';
import type { ExerciseConfig } from '../types';
import { chainItem, intervalChain } from './chain';
import { compareItem, COMPARE_LEVELS, intervalCompare } from './compare';
import { firstPitch, intervalIdentify } from './identify';
import {
  intervalItem,
  intervalItems,
  intervalSimilarity,
  parseIntervalItem,
  SIMPLE_IDS,
} from './items';
import { intervalPlay, parsePlayItem, playItem } from './play';

const base: Omit<ExerciseConfig, 'items'> = { voices: ['piano'], register: 'normal' };

describe('Intervall-Karten', () => {
  it('bildet und liest Karten', () => {
    expect(intervalItem('k6', 'down')).toBe('interval:k6:down');
    expect(parseIntervalItem('interval:k6:down')).toEqual({ interval: 'k6', direction: 'down' });
    expect(parseIntervalItem('interval:x:down')).toBeNull();
    expect(parseIntervalItem('interval:k6:seitwärts')).toBeNull();
    expect(parseIntervalItem('chord:k6:up')).toBeNull();
    expect(intervalItems(['r4', 'r5'], ['up', 'down'])).toEqual([
      'interval:r4:up',
      'interval:r5:up',
      'interval:r4:down',
      'interval:r5:down',
    ]);
  });

  it('hält typische Verwechslungen für sehr ähnlich', () => {
    expect(intervalSimilarity('r4', 'r5')).toBeGreaterThan(intervalSimilarity('r4', 'g3'));
    expect(intervalSimilarity('k3', 'g3')).toBe(0.95);
    expect(intervalSimilarity('k2', 'r8')).toBe(0);
  });
});

describe('interval.identify', () => {
  it('spielt genau das gefragte Intervall in der gefragten Richtung', () => {
    const items = intervalItems(SIMPLE_IDS, ['up', 'down', 'harmonic']);
    const rng = createRng(7);
    for (let i = 0; i < 300; i++) {
      const q = intervalIdentify.generate({ ...base, items }, rng);
      expect(q.high - q.low).toBe(intervalDef(q.interval).semitones);
      expect(midiOf(q.lowName)).toBe(q.low);
      expect(midiOf(q.highName)).toBe(q.high);
      expect(accidentalCount(q.lowName)).toBeLessThan(2);
      expect(accidentalCount(q.highName)).toBeLessThan(2);
      const plan = render(intervalIdentify.playback(q).main);
      if (q.direction === 'harmonic') {
        expect(plan.events.every((e) => e.at === 0)).toBe(true);
      } else {
        expect(plan.events[0]?.pitch).toBe(firstPitch(q));
        const [a, b] = plan.events;
        expect(Math.sign((b?.pitch ?? 0) - (a?.pitch ?? 0))).toBe(
          q.interval === 'r1' ? 0 : q.direction === 'up' ? 1 : -1,
        );
      }
    }
  });

  it('schreibt Intervalle korrekt', () => {
    const q = intervalIdentify.example(intervalItem('k3', 'up'));
    expect([q.lowName, q.highName]).toEqual(['C4', 'Eb4']);
    const down = intervalIdentify.example(intervalItem('g6', 'down'));
    expect([down.highName, down.lowName]).toEqual(['C5', 'Eb4']);
  });

  it('bewertet falsche Antworten mit Verwechslung', () => {
    const q = intervalIdentify.example(intervalItem('r4', 'up'));
    expect(intervalIdentify.evaluate(q, 'r5')).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: 'interval:r4:up', given: 'interval:r5:up' },
    });
  });

  it('macht die gegebene Antwort hörbar', () => {
    const q = intervalIdentify.example(intervalItem('r4', 'down'));
    const answer = intervalIdentify.answerPlayback(q, 'r5');
    expect(answer?.notes.map((n) => n.pitch)).toEqual([72, 65]);
  });

  it('bietet die Intervalle der Antwortkarten nach Größe an', () => {
    const config: ExerciseConfig = {
      ...base,
      items: [intervalItem('r8', 'up')],
      answerItems: [intervalItem('r8', 'up'), intervalItem('r5', 'down'), intervalItem('k3', 'up')],
    };
    const q = intervalIdentify.generate(config, createRng(1));
    expect(intervalIdentify.choices(config, q)).toEqual(['k3', 'r5', 'r8']);
  });

  it('bleibt mit der Bass-Klangfarbe im Bassumfang', () => {
    const rng = createRng(3);
    for (let i = 0; i < 100; i++) {
      const q = intervalIdentify.generate(
        { voices: ['bass'], register: 'normal', items: [intervalItem('r8', 'up')] },
        rng,
      );
      expect(q.low).toBeGreaterThanOrEqual(28);
      expect(q.high).toBeLessThanOrEqual(55);
    }
  });
});

describe('interval.compare', () => {
  it('hält die Schwierigkeitsstufe ein', () => {
    const rng = createRng(11);
    for (const level of ['far', 'mid', 'near', 'close'] as const) {
      for (let i = 0; i < 100; i++) {
        const q = intervalCompare.generate({ ...base, items: [compareItem(level)] }, rng);
        const diff = Math.abs(q.first.high - q.first.low - (q.second.high - q.second.low));
        expect(diff).toBeGreaterThanOrEqual(COMPARE_LEVELS[level].min);
        expect(diff).toBeLessThanOrEqual(COMPARE_LEVELS[level].max);
      }
    }
  });

  it('findet das größere Intervall', () => {
    const q = intervalCompare.example(compareItem('far'));
    expect(intervalCompare.solution(q)).toBe('second');
    expect(intervalCompare.evaluate(q, 'first').correct).toBe(false);
  });

  it('mischt Richtungen auf Wunsch', () => {
    const rng = createRng(5);
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      seen.add(
        intervalCompare.generate(
          { ...base, items: [compareItem('mid')], params: { direction: 'mixed' } },
          rng,
        ).direction,
      );
    }
    expect([...seen].sort()).toEqual(['down', 'harmonic', 'up']);
  });
});

describe('interval.play', () => {
  it('liest nur Karten von k2 bis Oktave', () => {
    expect(parsePlayItem('intplay:r5:up')).toEqual({ interval: 'r5', direction: 'up' });
    expect(parsePlayItem('intplay:r1:up')).toBeNull();
    expect(parsePlayItem('intplay:k9:up')).toBeNull();
    expect(parsePlayItem('intplay:r5:harmonic')).toBeNull();
  });

  it('erkennt, welches Intervall stattdessen gespielt wurde', () => {
    const q = intervalPlay.example(playItem('r5', 'up'));
    expect(q).toMatchObject({ start: 60, target: 67 });
    expect(intervalPlay.evaluate(q, 67).correct).toBe(true);
    expect(intervalPlay.evaluate(q, 65).confusion).toEqual({
      expected: 'intplay:r5:up',
      given: 'intplay:r4:up',
    });
    // Falsche Richtung: keine Verwechslung, aber falsch.
    expect(intervalPlay.evaluate(q, 53)).toEqual({ correct: false, score: 0 });
    const down = intervalPlay.example(playItem('k3', 'down'));
    expect(down).toMatchObject({ start: 72, target: 69 });
  });

  it('merkt sich, zwischen welchen Intervallen man vor „Prüfen“ geschwankt hat (D-137)', () => {
    const q = intervalPlay.example(playItem('r5', 'up'));
    const evaluate = (answer: unknown) => intervalPlay.evaluate(q, answer as number);
    // Große Terz, dann Quarte, dann die Quinte: zweimal umentschieden, am Ende richtig.
    const result = judgeDecision(
      { changes: 2, parts: 1, abandoned: [64, 65] },
      evaluate(67),
      evaluate,
    );
    expect(result.certainty).toBe('unsure');
    expect(result.wavered).toEqual([
      { expected: 'intplay:r5:up', given: 'intplay:g3:up' },
      { expected: 'intplay:r5:up', given: 'intplay:r4:up' },
    ]);
  });
});

describe('interval.chain', () => {
  it('erzeugt zusammenhängende Schritte aus der erlaubten Auswahl', () => {
    const rng = createRng(21);
    const config: ExerciseConfig = {
      ...base,
      items: [chainItem(3), chainItem(6)],
      params: { intervals: ['r4', 'r5', 'r8'] },
    };
    for (let i = 0; i < 200; i++) {
      const q = intervalChain.generate(config, rng);
      expect(q.notes.length).toBe(q.item === 'chain:3' ? 3 : 6);
      expect(q.steps.length).toBe(q.notes.length - 1);
      q.steps.forEach((step, k) => {
        expect(['r4', 'r5', 'r8']).toContain(step.interval);
        const diff = (q.notes[k + 1] ?? 0) - (q.notes[k] ?? 0);
        expect(Math.abs(diff)).toBe(intervalDef(step.interval).semitones);
        expect(step.direction).toBe(diff > 0 ? 'up' : 'down');
      });
      expect(intervalChain.choices(config, q)).toEqual(['r4', 'r5', 'r8']);
    }
  });

  it('gibt Teilpunkte für richtige Schritte', () => {
    const q = intervalChain.example(chainItem(4));
    expect(intervalChain.solution(q)).toEqual(['r5', 'k3', 'k2']);
    expect(intervalChain.evaluate(q, ['r5', 'g3', 'k2'])).toEqual({
      correct: false,
      score: 2 / 3,
    });
    expect(intervalChain.answerPlayback(q, ['r5', 'g3', 'k2'])?.notes.map((n) => n.pitch)).toEqual([
      60, 67, 63, 64,
    ]);
  });
});
