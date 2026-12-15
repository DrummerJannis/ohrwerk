import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { degreeSemitones } from '../degrees/items';
import type { AnyExercise, ExerciseConfig, SingAnswer, VoiceSpan } from '../types';
import { chordSingTones } from './chord-tones';
import { intervalSing, singInterval } from './interval';
import { singMatch } from './match';
import { singScaleTriad } from './scale-triad';
import {
  chromaFits,
  DEFAULT_VOICE_SPAN,
  octaveShiftInto,
  perfectAnswer,
  placeChroma,
  placeInSpan,
  shiftNoteOctave,
} from './shared';
import { clefFor, singLowerVoice, singSightReading } from './sight-reading';

const ALL: readonly AnyExercise[] = [
  singMatch,
  singInterval,
  intervalSing,
  singScaleTriad,
  chordSingTones,
  singSightReading,
  singLowerVoice,
] as AnyExercise[];

function config(logic: AnyExercise): ExerciseConfig {
  return { items: logic.allItems(), voices: ['piano'], register: 'normal' };
}

function targetsOf(logic: AnyExercise, q: Parameters<AnyExercise['evaluate']>[0]): number[] {
  return (logic.singTask?.(q)?.targets ?? []).map((t) => t.midi);
}

describe('Gesang: Lage im Stimmumfang', () => {
  it('Startton und Grundton passen in den Umfang', () => {
    const rng = createRng(3);
    const span: VoiceSpan = { low: 45, high: 64 };
    for (let i = 0; i < 200; i++) {
      const start = placeInSpan(rng, [-5, 7], span);
      expect(start - 5).toBeGreaterThanOrEqual(45);
      expect(start + 7).toBeLessThanOrEqual(64);
      const tonic = placeChroma(rng, 9, [0, 12], span);
      expect(tonic % 12).toBe(9);
      expect(tonic).toBeGreaterThanOrEqual(45);
      expect(tonic + 12).toBeLessThanOrEqual(64);
    }
    // Zu eng: mittig statt außerhalb.
    expect(placeInSpan(rng, [12], { low: 55, high: 62 })).toBe(53);
    expect(placeChroma(rng, 0, [0, 12], { low: 55, high: 62 }) % 12).toBe(0);
  });

  it('Oktavverschiebung legt Melodien mittig in den Umfang', () => {
    expect(octaveShiftInto([60, 72], { low: 43, high: 64 })).toBe(-12);
    expect(octaveShiftInto([48, 55], { low: 55, high: 76 })).toBe(12);
    expect(octaveShiftInto([60, 67], { low: 55, high: 72 })).toBe(0);
    expect(shiftNoteOctave('F#4', -1)).toBe('F#3');
    expect(shiftNoteOctave('Bb3', 2)).toBe('Bb5');
    expect(clefFor({ low: 43, high: 64 })).toBe('bass');
    expect(clefFor(DEFAULT_VOICE_SPAN)).toBe('treble');
    expect(chromaFits(7, [0, 12], { low: 45, high: 64 })).toBe(false);
    expect(chromaFits(9, [0, 12], { low: 45, high: 64 })).toBe(true);
  });

  it.each(ALL.map((l) => [l.id, l] as const))(
    '%s: alle Zieltöne im gemessenen und im Standard-Umfang',
    (_id, logic) => {
      const ranges: VoiceSpan[] = [
        { low: 43, high: 64 },
        { low: 55, high: 77 },
        DEFAULT_VOICE_SPAN,
      ];
      for (const voiceRange of ranges) {
        const rng = createRng(11);
        for (const item of logic.allItems()) {
          for (let i = 0; i < 25; i++) {
            const q = logic.generate(config(logic), rng, { target: item, voiceRange });
            for (const midi of targetsOf(logic, q)) {
              expect(midi).toBeGreaterThanOrEqual(voiceRange.low);
              expect(midi).toBeLessThanOrEqual(voiceRange.high);
            }
          }
        }
      }
    },
  );
});

describe('Gesang: Aufgaben', () => {
  it('Nachsingen: Fünftonraum ab do, keine Tonwiederholung', () => {
    const rng = createRng(5);
    for (let i = 0; i < 100; i++) {
      const q = singMatch.generate(config(singMatch), rng, { target: 'smatch:5' });
      const first = q.notes[0] ?? 0;
      const steps = q.notes.map((n) => n - first);
      expect(steps[0]).toBe(0);
      for (const s of steps) expect([0, 2, 4, 5, 7]).toContain(s);
      for (let j = 1; j < steps.length; j++) expect(steps[j]).not.toBe(steps[j - 1]);
      expect(singMatch.singTask?.(q)?.showTarget).toBe(false);
    }
    const one = singMatch.example('smatch:1');
    expect(singMatch.singTask?.(one)?.showTarget).toBe(true);
  });

  it('Intervalle: beide Töne singen oder nur den Zielton', () => {
    const q = singInterval.generate(config(singInterval), createRng(2), { target: 'sint:g3:down' });
    expect(q.target - q.start).toBe(-4);
    expect(targetsOf(singInterval, q)).toEqual([q.start, q.target]);
    const r = intervalSing.generate(config(intervalSing), createRng(2), { target: 'isng:r5:up' });
    expect(targetsOf(intervalSing, r)).toEqual([r.start + 7]);
    expect(intervalSing.isItem('sint:r5:up')).toBe(false);
    expect(singInterval.isItem('isng:r5:up')).toBe(false);
  });

  it('Tonleitern, Dreiklänge und Stufen nach der Kadenz', () => {
    const rng = createRng(8);
    const scale = singScaleTriad.generate(config(singScaleTriad), rng, {
      target: 'sst:scale:minor:down',
    });
    expect(scale.notes.map((n) => n - scale.tonicMidi)).toEqual([12, 10, 8, 7, 5, 3, 2, 0]);
    expect(scale.cadence).toBeNull();
    const triad = singScaleTriad.generate(config(singScaleTriad), rng, {
      target: 'sst:triad:major:up',
    });
    expect(triad.notes.map((n) => n - triad.tonicMidi)).toEqual([0, 4, 7, 12]);
    const degree = singScaleTriad.generate(config(singScaleTriad), rng, {
      target: 'sst:degree:minor:b6',
    });
    expect(degree.cadence?.length).toBeGreaterThan(1);
    expect((degree.notes[0] ?? 0) - degree.tonicMidi).toBe(degreeSemitones('b6'));
    expect(singScaleTriad.isItem('sst:degree:major:b6')).toBe(false);
  });

  it('Akkordtöne: der gefragte Ton aus dem gespielten Akkord', () => {
    const q = chordSingTones.generate(config(chordSingTones), createRng(4), {
      target: 'cst:dom7:seventh',
    });
    expect(q.pitches.map((p) => p - (q.pitches[0] ?? 0))).toEqual([0, 4, 7, 10]);
    expect(q.target).toBe(q.pitches[3]);
    expect(chordSingTones.isItem('cst:dur:seventh')).toBe(false);
  });

  it('Vom Blatt: frei oder mit Einzähler und Metronom, Notenbild im passenden Schlüssel', () => {
    const rng = createRng(21);
    const free = singSightReading.generate(config(singSightReading), rng, {
      target: 'ssr:steps',
    });
    const freeTask = singSightReading.singTask?.(free);
    expect(freeTask?.timed).toBeNull();
    expect(singSightReading.notation?.(free)?.bars.length).toBe(2);

    const exam = singSightReading.generate(config(singSightReading), rng, {
      target: 'ssr:exam',
      voiceRange: { low: 43, high: 64 },
    });
    expect(exam.bars).toBe(8);
    expect(exam.clef).toBe('bass');
    const task = singSightReading.singTask?.(exam);
    expect(task?.timed?.countIn).toBeGreaterThan(0);
    const starts = (task?.targets ?? []).map((t) => t.start ?? -1);
    const spb = 60 / exam.tempo;
    expect(starts[0]).toBeGreaterThanOrEqual((task?.timed?.countIn ?? 0) * spb - 0.001);
    for (let i = 1; i < starts.length; i++) {
      expect(starts[i] ?? 0).toBeGreaterThan(starts[i - 1] ?? 0);
    }
    const last = task?.targets.at(-1);
    expect((last?.start ?? 0) + (last?.duration ?? 0)).toBeLessThanOrEqual(
      (task?.timed?.until ?? 0) * spb,
    );
  });

  it('Unterstimme: Oberstimme klingt mit, Kopfhörer Pflicht', () => {
    const q = singLowerVoice.generate(config(singLowerVoice), createRng(9), {
      target: 'slv:4',
    });
    expect(q.upper).not.toBeNull();
    const task = singLowerVoice.singTask?.(q);
    expect(task?.strongHeadphones).toBe(true);
    expect(task?.timed?.backing.notes.some((n) => n.tag === 'upper')).toBe(true);
  });
});

describe('Gesang: Bewertung', () => {
  const q = singInterval.generate(config(singInterval), createRng(1), { target: 'sint:g3:up' });
  const task = singInterval.singTask?.(q);
  if (!task) throw new Error('keine Aufgabe');
  const perfect = perfectAnswer(task);
  const shifted = (cents: number, octave = 0): SingAnswer => ({
    ...perfect,
    notes: perfect.notes.map((n) => ({ ...n, midi: n.midi + cents / 100 + octave * 12 })),
  });

  it('Toleranz und Oktave', () => {
    expect(singInterval.evaluate(q, shifted(30))).toMatchObject({ correct: true, score: 1 });
    expect(singInterval.evaluate(q, { ...shifted(30), tolerance: 25 }).correct).toBe(false);
    expect(singInterval.evaluate(q, shifted(0, -1)).correct).toBe(false);
    expect(singInterval.evaluate(q, { ...shifted(0, -1), octave: true }).correct).toBe(true);
    expect(singInterval.evaluate(q, shifted(100))).toMatchObject({ correct: false, score: 0 });
    expect(singInterval.evaluate(q, 'Unsinn' as unknown as SingAnswer)).toMatchObject({
      correct: false,
      score: 0,
    });
  });

  it('mit Metronom: zu später Einsatz zählt halb', () => {
    const sight = singSightReading.generate(config(singSightReading), createRng(2), {
      target: 'ssr:minor',
    });
    const timed = singSightReading.singTask?.(sight);
    if (!timed) throw new Error('keine Aufgabe');
    const answer = perfectAnswer(timed);
    expect(singSightReading.evaluate(sight, answer).correct).toBe(true);
    const late = {
      ...answer,
      notes: answer.notes.map((n) => ({ ...n, start: n.start + 0.3, end: n.end + 0.3 })),
    };
    const result = singSightReading.evaluate(sight, late);
    expect(result.correct).toBe(false);
    expect(result.score).toBeGreaterThan(0.3);
    expect(result.score).toBeLessThan(0.75);
  });
});
