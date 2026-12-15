import { describe, expect, it } from 'vitest';
import { render } from '@/audio/plan';
import { PITCHED_VOICES } from '@/audio/types';
import { createRng } from '@/generators/rng';
import { exerciseIds, exerciseLogic } from './registry';
import { answerModeOf, type AnyExercise, type ExerciseConfig, type Register } from './types';

const REGISTERS: readonly Register[] = ['narrow', 'normal', 'wide'];

function fullConfig(logic: AnyExercise, register: Register): ExerciseConfig {
  return { items: logic.allItems(), voices: PITCHED_VOICES, register };
}

/**
 * Vertragstest: Jede Übung muss für jede Karte, Lage und Klangfarbe gültige Fragen liefern,
 * deterministisch sein und ihre eigene Lösung als richtig werten.
 */
describe.each(exerciseIds())('Vertrag %s', (id) => {
  const logic = exerciseLogic(id);

  it('kennt ihre Karten', () => {
    const items = logic.allItems();
    expect(items.length).toBeGreaterThan(0);
    expect(new Set(items).size).toBe(items.length);
    for (const item of items) expect(logic.isItem(item)).toBe(true);
    expect(logic.isItem('unbekannt:x')).toBe(false);
  });

  it.each(REGISTERS)('liefert 200 gültige Fragen in Lage „%s“', (register) => {
    const config = fullConfig(logic, register);
    const rng = createRng(4711);
    for (let i = 0; i < 200; i++) {
      const q = logic.generate(config, rng);
      expect(config.items).toContain(q.item);
      expect(config.voices).toContain(q.voice);

      // Lösung ist richtig, Fragen sind reine Daten.
      const solution = logic.solution(q);
      expect(logic.evaluate(q, solution)).toMatchObject({ correct: true, score: 1 });
      expect(JSON.parse(JSON.stringify(q))).toEqual(q);
      expect(JSON.parse(JSON.stringify(solution))).toEqual(solution);

      // Abspielbar und im Klavierumfang.
      const playback = logic.playback(q);
      const plan = render(playback.main, { tempo: playback.tempo, voice: q.voice });
      expect(plan.events.length).toBeGreaterThan(0);
      expect(plan.duration).toBeGreaterThan(0);
      for (const e of plan.events) {
        expect(e.pitch).toBeGreaterThanOrEqual(21);
        expect(e.pitch).toBeLessThanOrEqual(108);
        expect(e.dur).toBeGreaterThan(0);
      }
      if (playback.reference) {
        expect(render(playback.reference).events.length).toBeGreaterThan(0);
      }
      if (playback.prelude) {
        expect(render(playback.prelude).events.length).toBeGreaterThan(0);
      }
      for (const extra of [playback.solution, playback.afterAnswer]) {
        if (!extra) continue;
        const rendered = render(extra);
        expect(rendered.events.length).toBeGreaterThan(0);
        for (const e of rendered.events) {
          expect(e.pitch).toBeGreaterThanOrEqual(21);
          expect(e.pitch).toBeLessThanOrEqual(108);
        }
      }

      expect(logic.rtThresholdMs(q)).toBeGreaterThan(0);
    }
  });

  it('erfüllt die Zielkarte und ist deterministisch', () => {
    const config = fullConfig(logic, 'normal');
    for (const item of logic.allItems()) {
      const a = logic.generate(config, createRng(99), { target: item });
      const b = logic.generate(config, createRng(99), { target: item });
      expect(a.item).toBe(item);
      expect(a).toEqual(b);
    }
  });

  it('hat feste Beispiele zu jeder Karte', () => {
    for (const item of logic.allItems()) {
      const q = logic.example(item);
      expect(q.item).toBe(item);
      expect(logic.evaluate(q, logic.solution(q)).correct).toBe(true);
      expect(logic.example(item)).toEqual(q);
    }
  });

  it('hat eine symmetrische Ähnlichkeit zwischen 0 und 1', () => {
    const items = logic.allItems().slice(0, 12);
    for (const a of items) {
      expect(logic.similarity(a, a)).toBe(1);
      for (const b of items) {
        const s = logic.similarity(a, b);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
        expect(logic.similarity(b, a)).toBeCloseTo(s, 9);
      }
    }
  });

  it('bietet bei Auswahl-Übungen die Lösung als Antwort an', () => {
    const config = fullConfig(logic, 'normal');
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const q = logic.generate(config, rng);
      const mode = answerModeOf(logic, q);
      if (mode === 'keyboard') {
        expect(typeof logic.solution(q)).toBe('number');
        continue;
      }
      if (mode === 'tap') {
        // Tappen: Die ideale Antwort ist richtig, keine Tipps sind falsch.
        const task = logic.tapTask?.(q);
        expect(task).toBeTruthy();
        expect(task?.until).toBeGreaterThan(task?.from ?? Infinity);
        expect(logic.evaluate(q, logic.solution(q)).correct).toBe(true);
        expect(
          logic.evaluate(q, { taps: [], hands: [], input: 'keyboard', latencyMs: 0 }).correct,
        ).toBe(false);
        continue;
      }
      if (mode === 'sing') {
        // Singen: Die ideale Antwort ist richtig, Stille ist falsch, Zieltöne liegen im Klavierumfang.
        const task = logic.singTask?.(q);
        expect(task?.targets.length).toBeGreaterThan(0);
        for (const target of task?.targets ?? []) {
          expect(Number.isInteger(target.midi)).toBe(true);
          expect(target.midi).toBeGreaterThanOrEqual(21);
          expect(target.midi).toBeLessThanOrEqual(108);
        }
        expect(logic.evaluate(q, logic.solution(q)).correct).toBe(true);
        expect(logic.evaluate(q, { notes: [], tolerance: 50, octave: true }).correct).toBe(false);
        continue;
      }
      if (mode === 'notation') {
        // Noten aufschreiben: Die Lösung ist richtig, eine leere Antwort falsch.
        expect(logic.evaluate(q, logic.solution(q)).correct).toBe(true);
        expect(logic.evaluate(q, { voices: [] }).correct).toBe(false);
        continue;
      }
      if (mode === 'chord' || mode === 'melody') {
        const keys = logic.solution(q);
        expect(Array.isArray(keys)).toBe(true);
        for (const key of keys as unknown[]) expect(typeof key).toBe('number');
        // Eine Melodie bewertet sich selbst als richtig.
        if (mode === 'melody') expect(logic.evaluate(q, keys).correct).toBe(true);
        continue;
      }
      if (mode === 'hands') {
        // Zwei Hände: Melodie und Grundtöne als Tasten; die Lösung ist richtig, nichts ist falsch.
        const hands = logic.solution(q) as { melody: unknown[]; bass: unknown[] };
        for (const key of [...hands.melody, ...hands.bass]) expect(typeof key).toBe('number');
        expect(logic.evaluate(q, hands).correct).toBe(true);
        expect(logic.evaluate(q, { melody: [], bass: [] }).correct).toBe(false);
        continue;
      }
      if (mode === 'chords') {
        // Akkordfolge: je Akkord Tasten im Klavierumfang; die Lösung ist richtig, nichts ist falsch.
        const chords = logic.solution(q) as unknown[][];
        expect(chords.length).toBeGreaterThan(0);
        for (const chord of chords) {
          for (const key of chord) expect(typeof key).toBe('number');
        }
        expect(logic.evaluate(q, chords).correct).toBe(true);
        expect(logic.evaluate(q, []).correct).toBe(false);
        continue;
      }
      const choices = logic.choices(config, q);
      const solution = logic.solution(q);
      const parts = Array.isArray(solution) ? (solution as unknown[]) : [solution];
      for (const part of parts) expect(choices).toContain(part);
    }
  });
});
