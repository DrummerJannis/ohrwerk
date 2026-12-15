import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { answerModeOf, type ExerciseConfig } from '../types';
import { COUNTS, countItem, countPitches, parseCountItem, polyCount } from './count';
import { MIDDLE_DIRECTIONS, middleItem, parseMiddleItem, polyMiddleVoice } from './middle-voice';
import {
  MOTIONS,
  MOTION_LENGTHS,
  motionItem,
  motionOfPitches,
  motionSequenceItem,
  parseMotionItem,
  parseMotionSequenceItem,
  polyMotion,
} from './motion';
import { isChordTone, stepMidi } from './shared';
import { PARTS, parsePartItem, partItem, polyWhichVoice } from './which-voice';

const config = (items: string[], params?: ExerciseConfig['params']): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  ...(params ? { params } : {}),
});

describe('Leiterstufen', () => {
  it('rechnet Stufen in Dur um, auch unter dem Grundton', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((s) => stepMidi(60, s))).toEqual([
      60, 62, 64, 65, 67, 69, 71, 72,
    ]);
    expect([-1, -3, -7].map((s) => stepMidi(60, s))).toEqual([59, 55, 48]);
  });

  it('kennt die Akkordtöne leitereigener Dreiklänge', () => {
    expect([0, 2, 4, 7, -3].every((s) => isChordTone(0, s))).toBe(true);
    expect(isChordTone(0, 1)).toBe(false);
    expect([4, 6, 8].every((s) => isChordTone(4, s))).toBe(true);
  });
});

describe('poly.count', () => {
  it('liest und schreibt Karten', () => {
    for (const n of COUNTS) expect(parseCountItem(countItem(n))).toBe(n);
    expect(parseCountItem('count:7')).toBeNull();
    expect(parseCountItem('count:3:x')).toBeNull();
  });

  it('baut Klänge mit lauter verschiedenen Tonklassen und Abständen ab kleiner Terz', () => {
    const rng = createRng(3);
    for (let i = 0; i < 300; i++) {
      const count = COUNTS[i % COUNTS.length] ?? 2;
      const pitches = countPitches(rng, count, 48, 84);
      expect(pitches).toHaveLength(count);
      expect(new Set(pitches.map((p) => p % 12)).size).toBe(count);
      for (let k = 1; k < pitches.length; k++) {
        const gap = (pitches[k] ?? 0) - (pitches[k - 1] ?? 0);
        expect(gap).toBeGreaterThanOrEqual(3);
        expect(gap).toBeLessThanOrEqual(9);
      }
      expect(Math.min(...pitches)).toBeGreaterThanOrEqual(48);
      expect(Math.max(...pitches)).toBeLessThanOrEqual(84);
    }
  });

  it('bleibt in einer zu engen Lage beim festen Beispiel', () => {
    const pitches = countPitches(createRng(1), 6, 60, 66);
    expect(pitches).toHaveLength(6);
    expect(new Set(pitches.map((p) => p % 12)).size).toBe(6);
  });

  it('fragt die Zahl, bietet die Zahlen geordnet an und verrät sie nicht im Arpeggio', () => {
    const cfg = config([countItem(5), countItem(2), countItem(3)]);
    const q = polyCount.generate(cfg, createRng(9), { target: countItem(5) });
    expect(q.pitches).toHaveLength(5);
    expect(polyCount.choices(cfg, q)).toEqual([countItem(2), countItem(3), countItem(5)]);
    const playback = polyCount.playback(q);
    expect(playback.canArpeggiate).toBe(false);
    expect(playback.solution?.notes.length).toBe(10);
    expect(polyCount.evaluate(q, countItem(3))).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: countItem(5), given: countItem(3) },
    });
    expect(polyCount.similarity(countItem(2), countItem(3))).toBeGreaterThan(
      polyCount.similarity(countItem(2), countItem(6)),
    );
  });
});

describe('poly.motion', () => {
  const pairs = (q: { lower: number[]; upper: number[] }) =>
    q.lower.slice(1).map((_, i) => ({
      lower: [q.lower[i] ?? 0, q.lower[i + 1] ?? 0] as [number, number],
      upper: [q.upper[i] ?? 0, q.upper[i + 1] ?? 0] as [number, number],
    }));

  it('liest und schreibt Karten', () => {
    for (const m of MOTIONS) expect(parseMotionItem(motionItem(m))).toBe(m);
    for (const n of MOTION_LENGTHS) expect(parseMotionSequenceItem(motionSequenceItem(n))).toBe(n);
    expect(parseMotionItem('motion:similar')).toBeNull();
    expect(parseMotionSequenceItem('motionseq:5')).toBeNull();
  });

  it('erzeugt genau die gefragte Bewegung, ohne Stimmkreuzung und in Konsonanzen', () => {
    const rng = createRng(21);
    const cfg = config(MOTIONS.map(motionItem));
    for (let i = 0; i < 300; i++) {
      const q = polyMotion.generate(cfg, rng);
      const want = parseMotionItem(q.item);
      expect(q.lower).toHaveLength(2);
      const [pair] = pairs(q);
      expect(pair && motionOfPitches(pair.lower, pair.upper)).toBe(want);
      q.lower.forEach((low, k) => {
        const gap = (q.upper[k] ?? 0) - low;
        // Terz, Quinte, Sexte, Oktave oder Dezime (in Halbtönen).
        expect([3, 4, 7, 8, 9, 12, 15, 16]).toContain(gap);
      });
      if (want === 'parallel') {
        expect([3, 4, 8, 9, 15, 16]).toContain((q.upper[0] ?? 0) - (q.lower[0] ?? 0));
      }
    }
  });

  it('fragt ganze Sätze Bewegung für Bewegung ab', () => {
    const rng = createRng(5);
    const cfg = config(MOTION_LENGTHS.map(motionSequenceItem));
    for (let i = 0; i < 200; i++) {
      const q = polyMotion.generate(cfg, rng);
      const length = parseMotionSequenceItem(q.item) ?? 0;
      expect(answerModeOf(polyMotion, q)).toBe('sequence');
      expect(q.motions).toHaveLength(length);
      expect(q.lower).toHaveLength(length + 1);
      pairs(q).forEach((pair, k) => {
        expect(motionOfPitches(pair.lower, pair.upper)).toBe(q.motions[k]);
      });
      // Nie dreimal hintereinander dieselbe Bewegung.
      for (let k = 2; k < q.motions.length; k++) {
        expect(q.motions[k] === q.motions[k - 1] && q.motions[k] === q.motions[k - 2]).toBe(false);
      }
      expect(polyMotion.choices(cfg, q)).toEqual(MOTIONS.map(motionItem));
    }
  });

  it('wertet Sätze anteilig', () => {
    const q = polyMotion.example(motionSequenceItem(4));
    expect(q.motions).toEqual(['contrary', 'parallel', 'oblique', 'contrary']);
    pairs(q).forEach((pair, k) => {
      expect(motionOfPitches(pair.lower, pair.upper)).toBe(q.motions[k]);
    });
    const answer = q.motions.map(motionItem);
    answer[1] = motionItem('oblique');
    expect(polyMotion.evaluate(q, answer)).toEqual({ correct: false, score: 0.75 });
  });

  it('hat passende Beispiele für einzelne Bewegungen', () => {
    for (const m of MOTIONS) {
      const q = polyMotion.example(motionItem(m));
      const [pair] = pairs(q);
      expect(pair && motionOfPitches(pair.lower, pair.upper)).toBe(m);
      expect(answerModeOf(polyMotion, q)).toBe('choice');
    }
  });
});

describe('poly.whichVoice', () => {
  const changed = (q: { first: number[]; second: number[] }) =>
    q.first.flatMap((p, i) => (p === q.second[i] ? [] : [i]));
  const INDEX = { b: 0, t: 1, a: 2, s: 3 } as const;

  it('liest und schreibt Karten', () => {
    for (const p of PARTS) expect(parsePartItem(partItem(p))).toBe(p);
    expect(parsePartItem('voice:x')).toBeNull();
  });

  it('bewegt genau die gefragte Stimme, ohne Kreuzung', () => {
    const rng = createRng(8);
    const cfg = config(PARTS.map(partItem));
    for (let i = 0; i < 300; i++) {
      const q = polyWhichVoice.generate(cfg, rng);
      expect(changed(q)).toEqual([INDEX[q.part]]);
      expect(q.inner).toBeNull();
      for (const chord of [q.first, q.second]) {
        expect(chord).toHaveLength(4);
        for (let k = 1; k < 4; k++) expect(chord[k] ?? 0).toBeGreaterThan(chord[k - 1] ?? 0);
        expect(chord[0]).toBeGreaterThanOrEqual(38);
        expect(chord[3]).toBeLessThanOrEqual(81);
      }
      const step = Math.abs((q.second[INDEX[q.part]] ?? 0) - (q.first[INDEX[q.part]] ?? 0));
      expect(step).toBeGreaterThanOrEqual(1);
      expect(step).toBeLessThanOrEqual(4);
    }
  });

  it('lässt bei „Außenstimmen“ zusätzlich eine Mittelstimme gehen', () => {
    const rng = createRng(13);
    const cfg = config([partItem('s'), partItem('b')], { inner: 'move' });
    for (let i = 0; i < 200; i++) {
      const q = polyWhichVoice.generate(cfg, rng);
      expect(q.inner === 'a' || q.inner === 't').toBe(true);
      const moved = changed(q);
      expect(moved).toContain(INDEX[q.part]);
      expect(moved).toContain(INDEX[q.inner ?? 'a']);
      expect(moved).toHaveLength(2);
    }
    expect(polyWhichVoice.choices(cfg, polyWhichVoice.example(partItem('s')))).toEqual([
      partItem('s'),
      partItem('b'),
    ]);
  });

  it('hat Beispiele, in denen nur die gefragte Stimme geht', () => {
    for (const p of PARTS) {
      const q = polyWhichVoice.example(partItem(p));
      expect(changed(q)).toEqual([INDEX[p]]);
      expect(q.first).toEqual([48, 55, 60, 64]);
    }
  });
});

describe('poly.middleVoice', () => {
  const direction = (q: { first: number[]; second: number[] }) => {
    const d = Math.sign((q.second[1] ?? 0) - (q.first[1] ?? 0));
    return d > 0 ? 'up' : d < 0 ? 'down' : 'same';
  };

  it('liest und schreibt Karten', () => {
    for (const d of MIDDLE_DIRECTIONS) expect(parseMiddleItem(middleItem(d))).toBe(d);
    expect(parseMiddleItem('middle:left')).toBeNull();
  });

  it('führt die Mittelstimme in die gefragte Richtung, die Außenstimmen bewegen sich', () => {
    const rng = createRng(34);
    const cfg = config(MIDDLE_DIRECTIONS.map(middleItem));
    for (let i = 0; i < 300; i++) {
      const q = polyMiddleVoice.generate(cfg, rng);
      expect(direction(q)).toBe(q.direction);
      expect(q.first[0] !== q.second[0] || q.first[2] !== q.second[2]).toBe(true);
      for (const chord of [q.first, q.second]) {
        expect(chord).toHaveLength(3);
        expect((chord[1] ?? 0) - (chord[0] ?? 0)).toBeGreaterThanOrEqual(2);
        expect((chord[2] ?? 0) - (chord[1] ?? 0)).toBeGreaterThanOrEqual(2);
        expect(chord[2]).toBeLessThanOrEqual(79);
      }
      // Jede Stimme höchstens eine große Terz weit.
      for (let k = 0; k < 3; k++) {
        expect(Math.abs((q.second[k] ?? 0) - (q.first[k] ?? 0))).toBeLessThanOrEqual(4);
      }
    }
  });

  it('hat Beispiele in C-Dur', () => {
    for (const d of MIDDLE_DIRECTIONS) {
      const q = polyMiddleVoice.example(middleItem(d));
      expect(q.first).toEqual([60, 64, 67]);
      expect(direction(q)).toBe(d);
    }
    const q = polyMiddleVoice.example(middleItem('up'));
    // Lösung: erst der Satz, dann die Mittelstimme allein.
    const solution = polyMiddleVoice.playback(q).solution;
    expect(solution?.notes.slice(-2).map((n) => n.pitch)).toEqual([64, 65]);
  });
});
