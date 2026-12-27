import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { keysUpTo } from '@/theory/keys';
import type { ExerciseConfig } from '../types';
import { chroma } from './accompany';
import {
  LEAD_ITEM,
  MELODY_LENGTHS,
  byEarMelody,
  melodyDegrees,
  melodyItem,
  melodyWithChord,
  parseMelodyItem,
} from './melody';

const config = (items: string[], keys?: number): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  ...(keys === undefined ? {} : { params: { keys } }),
});

const PENTACHORD = [0, 2, 4, 5, 7];

describe('byEar.melody', () => {
  it('liest und schreibt Karten', () => {
    expect(parseMelodyItem(melodyItem('penta', 4))).toEqual({ kind: 'penta', length: 4 });
    expect(parseMelodyItem('bymel:penta:7')).toBeNull();
    expect(parseMelodyItem('bymel:major:3')).toBeNull();
    expect(parseMelodyItem('bymel:penta:3:x')).toBeNull();
    expect(byEarMelody.allItems().filter((i) => i.startsWith('bymel:penta:'))).toHaveLength(
      MELODY_LENGTHS.length,
    );
    for (const item of byEarMelody.allItems()) expect(parseMelodyItem(item)).not.toBeNull();
  });

  it('zwei Töne: vom Grundton zu einer anderen Stufe im Fünftonraum', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const [first, second] = melodyDegrees(createRng(seed), 2);
      expect(first).toBe(0);
      expect(second).toBeGreaterThanOrEqual(1);
      expect(second).toBeLessThanOrEqual(4);
      seen.add(second ?? -1);
    }
    expect(seen.size).toBe(4);
  });

  it('Motive bleiben im Fünftonraum, ohne Tonwiederholung, Ende auf 1, 3 oder 5', () => {
    for (const length of [3, 4, 5, 6] as const) {
      const shapes = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const degrees = melodyDegrees(createRng(seed), length);
        expect(degrees).toHaveLength(length);
        shapes.add(degrees.join(''));
        degrees.forEach((d, i) => {
          expect(d).toBeGreaterThanOrEqual(0);
          expect(d).toBeLessThanOrEqual(4);
          const prev = degrees[i - 1];
          if (prev === undefined) return;
          expect(d).not.toBe(prev);
          // Drei Töne: höchstens Terzen, länger: höchstens Quarten.
          expect(Math.abs(d - prev)).toBeLessThanOrEqual(length === 3 ? 2 : 3);
        });
        expect([0, 2, 4]).toContain(degrees.at(-1));
        expect([0, 2, 4]).toContain(degrees[0]);
      }
      expect(shapes.size).toBeGreaterThan(length === 3 ? 10 : 40);
    }
  });

  it('Töne liegen im Fünftonraum der Tonart, Tonarten nach Parameter', () => {
    const items = MELODY_LENGTHS.map((n) => melodyItem('penta', n));
    for (const keys of [1, 3]) {
      const allowed = keysUpTo(keys, 'major').map((k) => k.tonic);
      for (let seed = 1; seed <= 150; seed++) {
        const q = byEarMelody.generate(config(items, keys), createRng(seed));
        expect(allowed).toContain(q.key.tonic);
        expect(q.tonic).toBeGreaterThanOrEqual(53);
        expect(q.tonic).toBeLessThanOrEqual(64);
        q.notes.forEach((n, i) => {
          expect(n - q.tonic).toBe(PENTACHORD[(q.degrees[i] ?? 1) - 1]);
        });
        expect(byEarMelody.solution(q)).toEqual(q.notes.slice(1));
      }
    }
  });

  it('bewertet Ton für Ton', () => {
    const q = byEarMelody.example('bymel:penta:5');
    const solution = byEarMelody.solution(q) as number[];
    expect(byEarMelody.evaluate(q, solution)).toEqual({ correct: true, score: 1 });
    const half = solution.map((n, i) => (i % 2 === 0 ? n : n + 1));
    const evaluation = byEarMelody.evaluate(q, half);
    expect(evaluation.correct).toBe(false);
    expect(evaluation.score).toBe(0.5);
    expect(byEarMelody.evaluate(q, solution.slice(0, 2)).correct).toBe(false);
  });

  it('spielt Tonika-Dreiklang, Melodie und deine Antwort ab dem Startton', () => {
    const q = byEarMelody.example('bymel:penta:3');
    const playback = byEarMelody.playback(q);
    expect(playback.main.notes.map((n) => n.pitch)).toEqual(q.notes);
    expect(playback.prelude?.notes).toHaveLength(4);
    expect(melodyWithChord(q).notes).toHaveLength(4 + q.notes.length);
    const yours = byEarMelody.answerPlayback(q, [q.tonic + 2, q.tonic + 4]);
    expect(yours?.notes.map((n) => n.pitch)).toEqual([q.notes[0], q.tonic + 2, q.tonic + 4]);
    expect(byEarMelody.answerPlayback(q, [])).toBeNull();
  });

  it('Ähnlichkeit sinkt mit dem Längenunterschied', () => {
    expect(byEarMelody.similarity('bymel:penta:3', 'bymel:penta:4')).toBeGreaterThan(
      byEarMelody.similarity('bymel:penta:3', 'bymel:penta:6'),
    );
  });

  it('neue Stücke enden auf der Tonika: I unter dem Schlusston, auch im Bass (D-170)', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = byEarMelody.generate(config([LEAD_ITEM], 4), createRng(seed));
      const bar = q.bar ?? 4;
      const chords = q.chords ?? [];
      const last = chords.at(-1);
      const final = q.timing?.at(-1);
      // Der Schlusston ist der Grundton, und mit ihm beginnt (oder klingt) die Tonika.
      expect(chroma((q.notes.at(-1) ?? 0) - q.tonic)).toBe(0);
      expect(last?.token).toBe('I');
      expect(last?.beat).toBeCloseTo(final?.beat ?? -1);
      expect((last?.beat ?? 0) + (last?.beats ?? 0)).toBeCloseTo(4 * bar);
      // Akkorde lückenlos: I, IV, V, I.
      chords.forEach((c, i) => {
        if (i > 0)
          expect(c.beat).toBeCloseTo((chords[i - 1]?.beat ?? 0) + (chords[i - 1]?.beats ?? 0));
      });
      expect(q.bass?.map((n) => chroma(n - q.tonic))).toEqual([0, 5, 7, 0]);
      expect(byEarMelody.evaluate(q, byEarMelody.solution(q)).correct).toBe(true);
    }
  });
});
