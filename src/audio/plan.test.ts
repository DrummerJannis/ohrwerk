import { describe, expect, it } from 'vitest';
import {
  MELODY_TAG,
  SLOWER_FACTOR,
  appendMusical,
  chordMusical,
  concatPlans,
  detunePlan,
  intervalMusical,
  musicalLength,
  progressionMusical,
  render,
  sequenceMusical,
  toneMusical,
} from './plan';

describe('render', () => {
  it('rechnet Schläge in Sekunden um', () => {
    const plan = render(sequenceMusical([60, 62, 64], 1), { tempo: 120 });
    expect(plan.events.map((e) => e.at)).toEqual([0, 0.5, 1]);
    expect(plan.events[0]?.dur).toBeCloseTo(0.475, 6);
    expect(plan.duration).toBeCloseTo(1.5, 6);
    expect(plan.markers?.map((m) => m.at)).toEqual([0, 0.5, 1]);
    expect(plan.events.every((e) => e.voice === 'piano')).toBe(true);
  });

  it('spielt langsamer', () => {
    const plan = render(toneMusical(60, 1), { tempo: 60, slower: true });
    expect(plan.duration).toBeCloseTo(1 / SLOWER_FACTOR, 6);
    expect(() => render(toneMusical(60), { tempo: 0 })).toThrow();
  });

  it('Akkorde: jeder Ton mit vollem Anschlag, Pegel 1/√n (D-166)', () => {
    const plan = render(chordMusical([60, 64, 67, 72]), { velocity: 0.8 });
    expect(plan.events).toHaveLength(4);
    for (const e of plan.events) {
      expect(e.vel).toBeCloseTo(0.8, 6);
      expect(e.gain).toBeCloseTo(0.5, 6);
    }
    expect(new Set(plan.events.map((e) => e.at)).size).toBe(1);
    // Einzeltöne und Folgen bleiben ohne Ausgleich.
    expect(render(toneMusical(60, 1)).events[0]?.gain).toBeUndefined();
    const sequence = render({
      notes: [
        { beat: 0, beats: 1, pitch: 60 },
        { beat: 1, beats: 1, pitch: 64 },
      ],
    });
    for (const e of sequence.events) expect(e.gain).toBeUndefined();
  });

  it('Melodie ist eine eigene Stimme: mit der Begleitung so laut wie dazwischen (D-168)', () => {
    const plan = render({
      notes: [
        { beat: 0, beats: 1, pitch: 72, tag: MELODY_TAG },
        { beat: 0, beats: 1, pitch: 48, tag: 'bass' },
        { beat: 0, beats: 1, pitch: 60, tag: 'chord' },
        { beat: 0, beats: 1, pitch: 64, tag: 'chord' },
        { beat: 0, beats: 1, pitch: 67, tag: 'chord' },
        { beat: 1, beats: 1, pitch: 74, tag: MELODY_TAG },
      ],
    });
    const melody = plan.events.filter((e) => e.tag === MELODY_TAG);
    expect(melody.map((e) => e.gain)).toEqual([undefined, undefined]);
    // Bass und Akkord sind weiter ein Klang, zusammen so laut wie ein Ton.
    const backing = plan.events.filter((e) => e.tag !== MELODY_TAG);
    expect(backing).toHaveLength(4);
    for (const e of backing) expect(e.gain).toBeCloseTo(0.5, 6);
  });

  it('Töne mit eigenem Pegel behalten ihn und zählen beim Ausgleich nicht mit', () => {
    const plan = render({
      notes: [
        { beat: 0, beats: 1, pitch: 48, gain: 0.5 },
        { beat: 0, beats: 1, pitch: 60 },
        { beat: 0, beats: 1, pitch: 64 },
        { beat: 1, beats: 1, pitch: 50, gain: 1 },
      ],
    });
    expect(plan.events.map((e) => e.gain)).toEqual([
      0.5,
      1 / Math.sqrt(2),
      1 / Math.sqrt(2),
      undefined,
    ]);
  });

  it('arpeggiert von unten nach oben und verschiebt Folgendes', () => {
    const music = progressionMusical([
      { pitches: [67, 60, 64], beats: 1 },
      { pitches: [65, 60, 69], beats: 1 },
    ]);
    const plan = render(music, { tempo: 60, arpeggiate: true, arpeggioGap: 0.3 });
    const first = plan.events.filter((e) => e.tag === 'c0');
    expect(first.map((e) => e.pitch)).toEqual([60, 64, 67]);
    expect(first.map((e) => e.at)).toEqual([0, 0.3, 0.6]);
    // alle Töne des Akkords enden gemeinsam
    const ends = first.map((e) => e.at + e.dur);
    expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(1e-9);
    const second = plan.events.filter((e) => e.tag === 'c1');
    expect(second[0]?.at).toBeCloseTo(1.6, 9);
    expect(plan.markers?.[1]?.at).toBeCloseTo(1.6, 9);
    expect(plan.duration).toBeCloseTo(3.2, 9);
  });

  it('strummt mit kleinem Versatz ohne Verlängerung', () => {
    const plan = render(chordMusical([60, 64, 67], 2), { tempo: 60, strum: true, strumGap: 0.02 });
    expect(plan.events.map((e) => e.at)).toEqual([0, 0.02, 0.04]);
    expect(plan.duration).toBeCloseTo(2, 9);
  });

  it('übernimmt Klangfarbe, Bus und Tag', () => {
    const plan = render(
      { notes: [{ beat: 0, beats: 1, pitch: 36, voice: 'kick', bus: 'metronome', vel: 1.5 }] },
      { voice: 'organ' },
    );
    expect(plan.events[0]).toMatchObject({ voice: 'kick', bus: 'metronome', vel: 1 });
  });
});

describe('Bausteine', () => {
  it('bildet Intervalle in allen Richtungen', () => {
    const up = render(intervalMusical(60, 67, 'up'), { tempo: 60 });
    expect(up.events.map((e) => e.pitch)).toEqual([60, 67]);
    const down = render(intervalMusical(60, 67, 'down'), { tempo: 60 });
    expect(down.events.map((e) => e.pitch)).toEqual([67, 60]);
    const harmonic = render(intervalMusical(60, 67, 'harmonic'), { tempo: 60 });
    expect(harmonic.events.map((e) => e.at)).toEqual([0, 0]);
    expect(harmonic.duration).toBeCloseTo(3, 9);
  });

  it('hängt Pläne aneinander und verstimmt', () => {
    const a = render(toneMusical(60, 1), { tempo: 60 });
    const b = render(sequenceMusical([62, 64]), { tempo: 60 });
    const joined = concatPlans([a, b], 0.5);
    expect(joined.events.map((e) => e.at)).toEqual([0, 1.5, 2.5]);
    expect(joined.duration).toBeCloseTo(3.5, 9);
    expect(joined.markers?.map((m) => m.at)).toEqual([1.5, 2.5]);
    expect(concatPlans([a]).markers).toBeUndefined();
    expect(detunePlan(a, 25).events[0]?.pitch).toBeCloseTo(60.25, 9);
  });
});

describe('appendMusical', () => {
  it('hängt die zweite Musik hinter die Länge der ersten', () => {
    const prelude = { notes: [{ beat: 0, beats: 0.5, pitch: 50 }], length: 2 };
    const main = sequenceMusical([60, 62]);
    const joined = appendMusical(prelude, main);
    expect(joined.notes.map((n) => n.beat)).toEqual([0, 2, 3]);
    expect(musicalLength(joined)).toBe(4);
    expect(joined.markers?.map((m) => m.beat)).toEqual([2, 3]);
  });

  it('nimmt ohne `length` das Ende der letzten Note', () => {
    expect(musicalLength(toneMusical(60, 3))).toBe(3);
    const joined = appendMusical(toneMusical(60, 3), toneMusical(62, 1));
    expect(joined.notes[1]?.beat).toBe(3);
    expect(joined.markers).toBeUndefined();
  });
});
