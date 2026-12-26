import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import type { ExerciseConfig, TapAnswer } from '../types';
import {
  dictationItem,
  dictationTapTask,
  dictationTargets,
  dictationTolerance,
  rhythmDictation,
} from './dictation';
import {
  beatSeconds,
  buildTapAnswer,
  isTapAnswer,
  LATENCY_TEST,
  measureLatency,
  perfectTaps,
  type RawTap,
} from './tapping';
import {
  rhythmTiming,
  TIMING_KINDS,
  timingBacking,
  timingItem,
  timingResult,
  timingTargets,
  type RhythmTimingQuestion,
} from './timing';

const config = (items: string[], params?: ExerciseConfig['params']): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  ...(params ? { params } : {}),
});

const answer = (taps: number[], input: TapAnswer['input'] = 'keyboard'): TapAnswer => ({
  taps,
  hands: taps.map(() => 0),
  input,
  latencyMs: 0,
});

function timingQ(kind: RhythmTimingQuestion['kind'], precision: 'pulse' | 'tight' = 'pulse') {
  return { ...rhythmTiming.example(timingItem(kind)), precision };
}

/** Zielzeiten in Sekunden, jede um `shift` ms verschoben und mit Wackeln ±`jitter` ms. */
function tapsFor(q: RhythmTimingQuestion, shift: number, jitter = 0, seed = 1): number[] {
  const rng = createRng(seed);
  const sec = beatSeconds(q.tempo);
  return timingTargets(q).map((b) => b * sec + (shift + (rng.next() * 2 - 1) * jitter) / 1000);
}

describe('Tipps zur Antwort machen', () => {
  it('zieht die Latenz je Eingabeart ab und verwirft Tipps im Einzähler', () => {
    const raw: RawTap[] = [
      { time: 0.5, hand: 0, input: 'touch' }, // im Einzähler
      { time: 2.04, hand: 0, input: 'touch' },
      { time: 2.54, hand: 0, input: 'touch' },
      { time: 3.01, hand: 1, input: 'keyboard' },
    ];
    const a = buildTapAnswer(raw, { tempo: 120, from: 3.5, until: 8 }, { touch: 40, keyboard: 10 });
    expect(a.taps).toEqual([2, 2.5, 3]);
    expect(a.hands).toEqual([0, 0, 1]);
    expect(a.input).toBe('touch');
    expect(a.latencyMs).toBe(40);
    expect(isTapAnswer(a)).toBe(true);
    expect(isTapAnswer({ taps: [1], hands: [], input: 'touch', latencyMs: 0 })).toBe(false);
    expect(isTapAnswer(['q'])).toBe(false);
  });

  it('Latenz-Assistent: Median der Abweichung, zu wenige oder wackelige Tipps', () => {
    const sec = beatSeconds(LATENCY_TEST.tempo);
    const rng = createRng(3);
    const steady: RawTap[] = Array.from({ length: LATENCY_TEST.clicks }, (_, i) => ({
      time: (LATENCY_TEST.countIn + i) * sec + 0.045 + (rng.next() - 0.5) * 0.02,
      hand: 0,
      input: 'touch',
    }));
    const ok = measureLatency(steady);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.input).toBe('touch');
      expect(ok.medianMs).toBeGreaterThanOrEqual(40);
      expect(ok.medianMs).toBeLessThanOrEqual(50);
    }
    expect(measureLatency(steady.slice(0, 5))).toMatchObject({ ok: false, reason: 'tooFew' });
    const shaky = steady.map((tap, i) => ({ ...tap, time: tap.time + (i % 2 ? 0.12 : -0.12) }));
    expect(measureLatency(shaky)).toMatchObject({ ok: false, reason: 'unsteady' });
  });
});

describe('rhythm.timing', () => {
  it('Ziele je Art: Viertel, Achtel, Offbeats, Lücke mit Eins danach', () => {
    expect(timingTargets(timingQ('click'))).toHaveLength(16);
    expect(timingTargets(timingQ('eighths'))).toHaveLength(32);
    const off = timingTargets(timingQ('offbeat'));
    expect(off[0]).toBe(4.5);
    const gap = timingTargets(timingQ('gap'));
    expect(gap).toHaveLength(17);
    expect(gap.at(-1)).toBe(20);
  });

  it('Begleitung: Einzähler, bei der Lücke zwei stille Takte', () => {
    const gap = timingBacking(timingQ('gap'));
    const beats = gap.notes.map((n) => n.beat);
    expect(beats.filter((b) => b < 4)).toHaveLength(4);
    expect(beats.filter((b) => b >= 12 && b < 20)).toEqual([]);
    expect(beats).toContain(20);
    const groove = timingBacking(timingQ('groove'));
    expect(groove.notes.some((n) => n.voice === 'kick')).toBe(true);
    expect(groove.notes.some((n) => n.voice === 'snare')).toBe(true);
  });

  it('bewertet Mittel und Streuung je nach Genauigkeit', () => {
    const pulse = timingQ('click');
    expect(rhythmTiming.evaluate(pulse, rhythmTiming.solution(pulse)).correct).toBe(true);
    // 30 ms zu früh, ruhig: beim Puls-Finden in Ordnung, bei Präzision nicht.
    const early = answer(tapsFor(pulse, -30, 5));
    expect(rhythmTiming.evaluate(pulse, early).correct).toBe(true);
    expect(timingResult(pulse, early).tendency).toBe('early');
    const tight = timingQ('click', 'tight');
    expect(rhythmTiming.evaluate(tight, answer(tapsFor(tight, -30, 5))).correct).toBe(false);
    expect(rhythmTiming.evaluate(tight, answer(tapsFor(tight, 4, 12))).correct).toBe(true);
    // Stark wackelig: auch beim Puls-Finden falsch.
    expect(rhythmTiming.evaluate(pulse, answer(tapsFor(pulse, 0, 110))).correct).toBe(false);
    // Die Hälfte fehlt.
    const half = tapsFor(pulse, 0).filter((_, i) => i % 2 === 0);
    const result = rhythmTiming.evaluate(pulse, answer(half));
    expect(result.correct).toBe(false);
    expect(result.score).toBeGreaterThan(0);
    expect(rhythmTiming.evaluate(pulse, answer([])).score).toBe(0);
  });

  it('Grafik-Daten: Raster, Takte, Kennzahlen', () => {
    const q = timingQ('click');
    const review = rhythmTiming.tapReview?.(q, answer(tapsFor(q, 10)));
    expect(review?.lanes).toHaveLength(1);
    expect(review?.bars.length).toBeGreaterThanOrEqual(4);
    expect(review?.stats?.meanMs).toBeCloseTo(10);
    expect(rhythmTiming.tapReview?.(q, 'x')).toBeNull();
  });

  it('jede Art erzeugt Fragen im Tempo-Bereich', () => {
    for (const kind of TIMING_KINDS) {
      const q = rhythmTiming.generate(
        config([timingItem(kind)], { precision: 'tight' }),
        createRng(2),
      );
      expect(q.precision).toBe('tight');
      expect(q.tempo).toBeGreaterThanOrEqual(70);
      expect(q.tempo).toBeLessThanOrEqual(132);
    }
  });
});

describe('rhythm.dictation zum Tappen', () => {
  const q = rhythmDictation.generate(
    config([dictationItem('eighth')], { input: 'tap', bars: 2 }),
    createRng(4),
  );

  it('Antwortart, Ziele nach einem Takt Einzähler, Aufnahme bis zum Ende', () => {
    expect(q.input).toBe('tap');
    expect(rhythmDictation.answerModeFor?.(q)).toBe('tap');
    const task = dictationTapTask(q);
    const targets = dictationTargets(q);
    const barBeats = q.rhythm.meter === '2/4' ? 2 : q.rhythm.meter === '3/4' ? 3 : 4;
    expect(targets[0]).toBe(barBeats);
    expect(task.until).toBe(barBeats * 3);
    // Der Rhythmus selbst klingt beim Tappen nicht mit, nur Klicks.
    expect(task.backing.notes.every((n) => n.voice === 'click' || n.voice === 'clickAccent')).toBe(
      true,
    );
  });

  it('zählt im 6/8-Takt in punktierten Vierteln ein, sonst in Vierteln', () => {
    expect(dictationTapTask(q).countStep).toBeUndefined();
    const compound = rhythmDictation.generate(
      config([dictationItem('compound')], { input: 'tap', meters: ['6/8'] }),
      createRng(3),
    );
    expect(compound.rhythm.meter).toBe('6/8');
    const task = dictationTapTask(compound);
    expect(task.countIn).toBe(2);
    expect(task.countStep).toBe(1.5);
    // Der Einzähler endet mit dem Takt: zwei Zählzeiten zu je anderthalb Schlägen.
    expect(task.countIn * (task.countStep ?? 1)).toBe(dictationTargets(compound)[0]);
  });

  it('genau: richtig; ein Tipp fehlt, zu viel oder zu weit daneben: falsch', () => {
    const solution = rhythmDictation.solution(q) as TapAnswer;
    expect(rhythmDictation.evaluate(q, solution)).toEqual({ correct: true, score: 1 });
    const tol = dictationTolerance(q);
    expect(tol).toBeGreaterThanOrEqual(0.05);
    expect(tol).toBeLessThanOrEqual(0.1);
    const shifted = answer(solution.taps.map((t) => t + tol * 0.8));
    expect(rhythmDictation.evaluate(q, shifted).correct).toBe(true);
    expect(rhythmDictation.evaluate(q, answer(solution.taps.slice(1))).correct).toBe(false);
    const extra = answer([...solution.taps, (solution.taps.at(-1) ?? 0) + 0.3]);
    expect(rhythmDictation.evaluate(q, extra).correct).toBe(false);
    const late = answer(solution.taps.map((t, i) => (i === 1 ? t + tol * 1.3 : t)));
    const graded = rhythmDictation.evaluate(q, late);
    expect(graded.correct).toBe(false);
    expect(graded.score).toBeGreaterThan(0.5);
  });

  it('Nachgetapptes ist anhörbar, Grafik hat das Raster der Taktart', () => {
    const solution = rhythmDictation.solution(q) as TapAnswer;
    const heard = rhythmDictation.answerPlayback(q, solution);
    expect(heard?.notes.length).toBeGreaterThan(solution.taps.length);
    const review = rhythmDictation.tapReview?.(q, solution);
    expect(review?.lanes[0]?.alignment.missed).toEqual([]);
    expect(review?.beats.length).toBeGreaterThan(0);
  });

  it('Bausteine bleiben der Standard', () => {
    const build = rhythmDictation.generate(config([dictationItem('eighth')]), createRng(4));
    expect(build.input).toBe('build');
    expect(rhythmDictation.tapTask?.(build)).toBeNull();
    expect(perfectTaps([1, 0.5]).taps).toEqual([0.5, 1]);
  });
});
