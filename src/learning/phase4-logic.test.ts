import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { confusionMatrix, confusionPairs, contrastPairs, decayWeight } from './confusion';
import {
  blockSizes,
  interleaveBlocks,
  planDaily,
  plannedMinutes,
  secondsPerQuestion,
  smoothedAccuracy,
  topicShare,
  type DailyBlock,
  type PlannerCard,
} from './daily';
import { cardGroup, dailySessionSpec, type DailyGroupConfig } from './daily-spec';
import {
  createStaircase,
  staircaseProgress,
  staircaseThreshold,
  stepFactor,
  stepStaircase,
  STAIRCASE_MAX_REVERSALS,
  STAIRCASE_MAX_TRIALS,
} from './staircase';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 14, 12).getTime();

describe('Verwechslungen', () => {
  it('klingen mit 14 Tagen Halbwertszeit ab', () => {
    expect(decayWeight(0)).toBe(1);
    expect(decayWeight(14 * DAY)).toBeCloseTo(0.5, 9);
    expect(decayWeight(28 * DAY)).toBeCloseTo(0.25, 9);
  });

  it('Matrix und Paare zählen beide Richtungen zusammen', () => {
    const events = [
      { at: NOW, exercise: 'x', expected: 'r4', given: 'r5' },
      { at: NOW, exercise: 'x', expected: 'r5', given: 'r4' },
      { at: NOW - 14 * DAY, exercise: 'x', expected: 'r4', given: 'r5' },
      { at: NOW, exercise: 'x', expected: 'k3', given: 'g3' },
      { at: NOW, exercise: 'x', expected: 'k3', given: 'k3' },
    ];
    const matrix = confusionMatrix(events, NOW);
    expect(matrix.get('x')?.get('r4')?.get('r5')).toBeCloseTo(1.5, 9);
    const pairs = confusionPairs(events, NOW);
    expect(pairs[0]).toMatchObject({ a: 'r4', b: 'r5', count: 3 });
    expect(pairs[0]?.score).toBeCloseTo(2.5, 9);
    expect(contrastPairs(events, NOW).map((p) => p.a)).toEqual(['r4']);
  });
});

describe('Staircase', () => {
  it('2-down-1-up mit kleiner werdenden Schritten', () => {
    expect(stepFactor(0)).toBe(2);
    expect(stepFactor(1)).toBeCloseTo(Math.SQRT2, 9);
    expect(stepFactor(4)).toBeCloseTo(2 ** 0.25, 9);
    let s = createStaircase();
    s = stepStaircase(s, true);
    expect(s.cents).toBe(100);
    s = stepStaircase(s, true);
    expect(s.cents).toBe(50);
    s = stepStaircase(s, false);
    expect(s.reversals).toEqual([50]);
    expect(s.cents).toBeCloseTo(50 * Math.SQRT2, 9);
  });

  it('konvergiert auf eine simulierte Schwelle und endet', () => {
    // Simulierter Hörer: unter 10 Cent rät er, darüber hört er es fast immer.
    const rng = createRng(3);
    let s = createStaircase();
    while (!s.done) s = stepStaircase(s, s.cents >= 10 ? rng.chance(0.97) : rng.chance(0.5));
    expect(
      s.reversals.length >= STAIRCASE_MAX_REVERSALS || s.trials.length >= STAIRCASE_MAX_TRIALS,
    ).toBe(true);
    const threshold = staircaseThreshold(s) ?? 0;
    expect(threshold).toBeGreaterThan(4);
    expect(threshold).toBeLessThan(20);
    expect(staircaseProgress(s)).toBe(1);
  });

  it('bleibt zwischen 1 und 400 Cent', () => {
    let s = createStaircase();
    for (let i = 0; i < 40; i++) s = stepStaircase(s, true);
    expect(Math.min(...s.trials.map((t) => t.cents))).toBeGreaterThanOrEqual(1);
    let w = createStaircase();
    for (let i = 0; i < 10; i++) w = stepStaircase(w, false);
    expect(w.cents).toBeLessThanOrEqual(400);
  });
});

function plannerCard(item: string, extra: Partial<PlannerCard> = {}): PlannerCard {
  return {
    item,
    exercise: item.startsWith('abs') ? 'pitch.absolute' : 'interval.identify',
    group: item.startsWith('abs') ? 'pitch.absolute|' : 'interval.identify|',
    due: NOW + DAY,
    retrievability: 0.95,
    introducedAt: NOW - 10 * DAY,
    paused: false,
    ...extra,
  };
}

describe('Tagestraining', () => {
  it('kurze Häppchen: Blöcke von höchstens 4 Fragen', () => {
    expect(blockSizes(0)).toEqual([]);
    expect(blockSizes(3)).toEqual([3]);
    expect(blockSizes(4)).toEqual([4]);
    expect(blockSizes(5)).toEqual([3, 2]);
    expect(blockSizes(9)).toEqual([3, 3, 3]);
    expect(blockSizes(20)).toEqual([4, 4, 4, 4, 4]);
  });

  it('mischt Blöcke ohne gleiche Übung nebeneinander, wo es geht', () => {
    const blocks: DailyBlock[] = ['a', 'a', 'b', 'b', 'c'].map((exercise) => ({
      group: exercise,
      exercise,
      kind: 'due',
      items: ['x'],
    }));
    const out = interleaveBlocks(blocks, createRng(1));
    for (let i = 1; i < out.length; i++) expect(out[i]?.exercise).not.toBe(out[i - 1]?.exercise);
  });

  it('nie zwei Blöcke desselben Themas hintereinander, wenn es irgendwie geht', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = createRng(seed);
      const names = ['a', 'b', 'c', 'd'].slice(0, rng.int(2, 4));
      const blocks: DailyBlock[] = names.flatMap((exercise) =>
        Array.from({ length: rng.int(1, 6) }, () => ({
          group: exercise,
          exercise,
          kind: 'due' as const,
          items: ['x'],
        })),
      );
      const out = interleaveBlocks(blocks, createRng(seed));
      expect(out).toHaveLength(blocks.length);
      const counts = names.map((n) => blocks.filter((b) => b.exercise === n).length);
      const biggest = Math.max(...counts);
      if (biggest <= blocks.length - biggest + 1) {
        for (let i = 1; i < out.length; i++)
          expect(out[i]?.exercise).not.toBe(out[i - 1]?.exercise);
      }
    }
  });

  it('verteilt ein übergroßes Thema gleichmäßig zwischen die anderen', () => {
    const blocks: DailyBlock[] = ['a', 'a', 'a', 'a', 'a', 'a', 'b', 'b'].map((exercise) => ({
      group: exercise,
      exercise,
      kind: 'due',
      items: ['x'],
    }));
    const out = interleaveBlocks(blocks, createRng(3))
      .map((b) => b.exercise)
      .join('');
    expect(out).toBe('aabaabaa');
  });

  it('geglättete Trefferquote', () => {
    expect(smoothedAccuracy(undefined)).toBe(0.5);
    expect(smoothedAccuracy([true, true, true])).toBeCloseTo(0.8, 9);
    expect(smoothedAccuracy([false, false])).toBeCloseTo(0.25, 9);
  });

  it('füllt das Zeitbudget: fällige zuerst, unsicherste vorn, dann Schwachstellen', () => {
    const cards: PlannerCard[] = [
      ...Array.from({ length: 30 }, (_, i) =>
        plannerCard(`interval:i${String(i)}:up`, { due: NOW - DAY, retrievability: 0.5 + i / 100 }),
      ),
      plannerCard('interval:weak:up'),
      plannerCard('abs:0'),
      plannerCard('abs:7', { paused: true, due: NOW - DAY }),
    ];
    const history = new Map([['interval:weak:up', [false, false, false, true]]]);
    const plan = planDaily({
      now: NOW,
      minutes: 10,
      cards,
      history,
      contrast: [],
      secondsPerQuestion: {},
      rng: createRng(5),
    });
    expect(plan.dueTotal).toBe(30);
    // 75 % von 600 s bei 12 s je Frage = 37 Fragen, es gibt aber nur 30 fällige.
    expect(plan.counts.due).toBe(30);
    expect(plan.plannedSeconds).toBeLessThanOrEqual(600);
    expect(plan.questions).toBe(50);
    const all = plan.blocks.flatMap((b) => b.items);
    expect(all).toContain('interval:weak:up');
    expect(all).not.toContain('abs:7');
    for (const block of plan.blocks) expect(block.items.length).toBeLessThanOrEqual(4);
    const counts = new Map<string, number>();
    for (const item of all) counts.set(item, (counts.get(item) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
  });

  it('nimmt bei knappem Budget die unsichersten fälligen Karten', () => {
    const cards = Array.from({ length: 40 }, (_, i) =>
      plannerCard(`interval:i${String(i)}:up`, { due: NOW - DAY, retrievability: i / 100 }),
    );
    const plan = planDaily({
      now: NOW,
      minutes: 10,
      cards,
      history: new Map(),
      contrast: [],
      secondsPerQuestion: { 'interval.identify': 20 },
      rng: createRng(5),
    });
    // 450 s / 20 s = 22 fällige; die unsichersten (i0–i21) sind dabei.
    expect(plan.counts.due).toBe(22);
    const all = new Set(plan.blocks.filter((b) => b.kind === 'due').flatMap((b) => b.items));
    expect(all.has('interval:i0:up')).toBe(true);
  });

  it('baut einen Kontrast-Block aus der stärksten Verwechslung', () => {
    const cards = [plannerCard('interval:r4:up'), plannerCard('interval:r5:up')];
    const plan = planDaily({
      now: NOW,
      minutes: 10,
      cards,
      history: new Map(),
      contrast: [
        {
          exercise: 'interval.identify',
          a: 'interval:r4:up',
          b: 'interval:r5:up',
          score: 3,
          count: 3,
          wavers: 0,
        },
      ],
      secondsPerQuestion: {},
      rng: createRng(2),
    });
    const contrast = plan.blocks.filter((b) => b.kind === 'contrast');
    // Sechs Fragen in zwei Häppchen, jedes mit beiden Antworten.
    expect(contrast.map((b) => b.items.length)).toEqual([3, 3]);
    expect(plan.counts.contrast).toBe(6);
    for (const block of contrast) {
      expect(block.pair).toEqual(['interval:r4:up', 'interval:r5:up']);
      expect(new Set(block.items)).toEqual(new Set(['interval:r4:up', 'interval:r5:up']));
    }
  });

  it('kein Thema bekommt mehr als ein Viertel der Zeit, solange andere genug haben', () => {
    const topics = [
      'interval.identify',
      'pitch.absolute',
      'theory.keys',
      'chord.quality',
      'scale.identify',
    ];
    const cards: PlannerCard[] = topics.flatMap((exercise, t) =>
      Array.from({ length: t === 0 ? 80 : 30 }, (_, i) =>
        plannerCard(`${exercise}:${String(i)}`, {
          exercise,
          group: exercise,
          due: NOW - DAY,
          // Das erste Thema ist am unsichersten: ohne Deckel bekäme es fast alles.
          retrievability: t === 0 ? 0.1 : 0.8,
        }),
      ),
    );
    const plan = planDaily({
      now: NOW,
      minutes: 15,
      cards,
      history: new Map(),
      contrast: [],
      secondsPerQuestion: {},
      rng: createRng(9),
    });
    const all = plan.blocks.flatMap((b) => b.items.map(() => b.exercise));
    for (const topic of topics) {
      expect(all.filter((e) => e === topic).length * 12).toBeLessThanOrEqual(15 * 60 * 0.25);
    }
    expect(plan.plannedSeconds).toBeGreaterThan(15 * 60 * 0.9);
    for (let i = 1; i < plan.blocks.length; i++) {
      expect(plan.blocks[i]?.exercise).not.toBe(plan.blocks[i - 1]?.exercise);
      expect(plan.blocks[i]?.items.length).toBeLessThanOrEqual(4);
    }
  });

  it('bei zwei Themen je die Hälfte; ein großes Thema füllt nur auf, wenn sonst nichts da ist', () => {
    expect(topicShare(1)).toBe(1);
    expect(topicShare(2)).toBe(0.5);
    expect(topicShare(3)).toBeCloseTo(1 / 3, 9);
    expect(topicShare(8)).toBe(0.25);
    const cards: PlannerCard[] = [
      ...Array.from({ length: 60 }, (_, i) =>
        plannerCard(`interval:i${String(i)}:up`, { due: NOW - DAY, retrievability: 0.2 }),
      ),
      plannerCard('abs:0', { due: NOW - DAY, retrievability: 0.9 }),
    ];
    const plan = planDaily({
      now: NOW,
      minutes: 10,
      cards,
      history: new Map(),
      contrast: [],
      secondsPerQuestion: {},
      rng: createRng(4),
    });
    // Das kleine Thema ist dabei, das große füllt den Rest der 10 Minuten.
    expect(plan.blocks.some((b) => b.exercise === 'pitch.absolute')).toBe(true);
    expect(plan.plannedSeconds).toBe(600);
  });

  it('ohne Karten gibt es nichts zu tun', () => {
    const plan = planDaily({
      now: NOW,
      minutes: 15,
      cards: [],
      history: new Map(),
      contrast: [],
      secondsPerQuestion: {},
      rng: createRng(1),
    });
    expect(plan.questions).toBe(0);
  });

  it('Dauer in ganzen Minuten, wie Startseite und Training sie zeigen (D-138)', () => {
    expect(plannedMinutes({ plannedSeconds: 0 })).toBe(1);
    expect(plannedMinutes({ plannedSeconds: 84 })).toBe(1);
    expect(plannedMinutes({ plannedSeconds: 150 })).toBe(3);
    expect(plannedMinutes({ plannedSeconds: 600 })).toBe(10);
  });

  it('lernt die Sekunden pro Frage je Übung', () => {
    const attempts = Array.from({ length: 8 }, (_, i) => ({
      at: NOW + i * 9000,
      sessionId: 1,
      exercise: 'interval.identify',
    }));
    expect(secondsPerQuestion(attempts)).toEqual({ 'interval.identify': 9 });
    expect(secondsPerQuestion(attempts.slice(0, 3))).toEqual({});
  });
});

describe('Tagestraining als Sitzung', () => {
  it('gruppiert nach Übung und Zusatzangaben, unabhängig von der Reihenfolge', () => {
    expect(cardGroup('interval.identify', null)).toBe('interval.identify');
    expect(cardGroup('interval.identify', {})).toBe('interval.identify');
    expect(cardGroup('x', { b: 1, a: 'y' })).toBe(cardGroup('x', { a: 'y', b: 1 }));
    expect(cardGroup('x', { a: 1 })).not.toBe(cardGroup('x', { a: 2 }));
  });

  it('baut Teile je Gruppe, Kontrast-Teile mit zwei Antworten und eine feste Reihenfolge', () => {
    const blocks: DailyBlock[] = [
      { group: 'g1', exercise: 'e1', kind: 'due', items: ['a', 'b'] },
      {
        group: 'contrast|e1|a|c',
        exercise: 'e1',
        kind: 'contrast',
        items: ['a', 'c', 'a'],
        pair: ['a', 'c'],
      },
      { group: 'g1', exercise: 'e1', kind: 'fill', items: ['c'] },
      { group: 'g2', exercise: 'e2', kind: 'weak', items: ['x'] },
    ];
    const configs: Record<string, DailyGroupConfig> = {
      g1: {
        exercise: 'e1',
        voices: ['piano'],
        register: 'normal',
        params: null,
        known: ['a', 'b', 'c', 'd'],
      },
      g2: { exercise: 'e2', voices: ['sine'], register: 'narrow', params: { p: 1 }, known: ['x'] },
    };
    const plan = {
      blocks,
      questions: 7,
      budgetSeconds: 600,
      plannedSeconds: 84,
      counts: { due: 2, weak: 1, contrast: 3, fill: 1 },
      dueTotal: 2,
    };
    const spec = dailySessionSpec(
      plan,
      (block) => configs[block.group.startsWith('contrast|') ? 'g1' : block.group] ?? null,
      7,
    );
    if (!spec) throw new Error('keine Sitzung');
    expect(spec.parts).toHaveLength(3);
    expect(spec.parts[0]?.config.items).toEqual(['a', 'b', 'c']);
    expect(spec.parts[0]?.config.answerItems).toEqual(['a', 'b', 'c', 'd']);
    expect(spec.parts[1]?.config.answerItems).toEqual(['a', 'c']);
    expect(spec.parts[2]?.config.params).toEqual({ p: 1 });
    expect(spec.parts[2]?.config.register).toBe('narrow');
    expect(spec.sequence?.map((e) => `${e.item}${String(e.part)}`)).toEqual([
      'a0',
      'b0',
      'a1',
      'c1',
      'a1',
      'c0',
      'x2',
    ]);
    expect(spec.count).toBe(7);
    expect(spec.passAt).toBe(0);
  });

  it('gibt ohne Fragen keine Sitzung', () => {
    const empty = {
      blocks: [],
      questions: 0,
      budgetSeconds: 600,
      plannedSeconds: 0,
      counts: { due: 0, weak: 0, contrast: 0, fill: 0 },
      dueTotal: 0,
    };
    expect(dailySessionSpec(empty, () => null, 1)).toBeNull();
  });
});
