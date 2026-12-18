import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { LOOP_BEATS, mixLoop } from '@/exercises/eng/loop';
import {
  AB_DEMO,
  OCTAVE_BANDS,
  OCTAVE_Q,
  THIRD_BANDS,
  THIRD_Q,
  abSideAt,
  abTimeline,
  dbToGain,
  distortionCurve,
  gainToDb,
  impulseResponse,
  loopable,
  meanSquareDb,
  qForBandwidth,
} from './effects';
import { noiseData } from './instruments/noise';

describe('Effekte als Daten', () => {
  it('kennt Oktav- und Terzbänder von 63 Hz bis 16 kHz', () => {
    expect(OCTAVE_BANDS).toHaveLength(9);
    expect(THIRD_BANDS).toHaveLength(25);
    expect(THIRD_BANDS[0]).toBe(63);
    expect(THIRD_BANDS.at(-1)).toBe(16000);
    for (const f of OCTAVE_BANDS) expect(THIRD_BANDS).toContain(f);
    // Je drei Terzen ergeben eine Oktave.
    for (let i = 3; i < THIRD_BANDS.length; i++) {
      const ratio = (THIRD_BANDS[i] ?? 0) / (THIRD_BANDS[i - 3] ?? 1);
      expect(ratio).toBeGreaterThan(1.9);
      expect(ratio).toBeLessThan(2.1);
    }
  });

  it('rechnet Bandbreite in Güte um', () => {
    expect(OCTAVE_Q).toBeCloseTo(1.414, 2);
    expect(THIRD_Q).toBeCloseTo(4.318, 2);
    expect(qForBandwidth(2)).toBeCloseTo(0.667, 2);
  });

  it('rechnet Dezibel und Faktoren hin und zurück', () => {
    expect(dbToGain(6)).toBeCloseTo(1.995, 3);
    expect(dbToGain(-20)).toBeCloseTo(0.1, 6);
    expect(gainToDb(dbToGain(-3.5))).toBeCloseTo(-3.5, 6);
    expect(gainToDb(0)).toBe(-240);
  });

  it('plant den Ablauf A, B, A, B mit Umschaltzeiten', () => {
    const { switches, end } = abTimeline(AB_DEMO, 1);
    expect(switches.map((s) => [s.time, s.side])).toEqual([
      [1, 'a'],
      [3.5, 'b'],
      [6, 'a'],
      [8.5, 'b'],
    ]);
    expect(end).toBe(11);
    expect(abSideAt(switches, 0)).toBe('a');
    expect(abSideAt(switches, 4)).toBe('b');
    expect(abSideAt(switches, 7)).toBe('a');
    expect(abSideAt(switches, 20)).toBe('b');
  });

  it('formt Verzerrung weich und symmetrisch', () => {
    const curve = distortionCurve(6, 1025);
    expect(curve[0]).toBeCloseTo(-1, 6);
    expect(curve[512]).toBeCloseTo(0, 6);
    expect(curve[1024]).toBeCloseTo(1, 6);
    for (let i = 1; i < curve.length; i++) expect(curve[i] ?? 0).toBeGreaterThan(curve[i - 1] ?? 0);
    // Stärkere Verzerrung: steiler um die Mitte.
    const soft = distortionCurve(1.5, 1025);
    expect(Math.abs(curve[600] ?? 0)).toBeGreaterThan(Math.abs(soft[600] ?? 0));
  });

  it('erzeugt eine abklingende, reproduzierbare Impulsantwort', () => {
    const sr = 8000;
    const [left, right] = impulseResponse(2, sr);
    const [again] = impulseResponse(2, sr);
    expect(left).toEqual(again);
    expect(left).not.toEqual(right);
    expect(left.length).toBe(Math.round(0.012 * sr) + 2 * sr);
    const energy = (from: number, to: number) =>
      meanSquareDb([left.subarray(Math.round(from * sr), Math.round(to * sr))]);
    // Nach 1 s etwa 30 dB leiser (−60 dB nach 2 s).
    expect(energy(0.05, 0.15) - energy(1.0, 1.1)).toBeGreaterThan(25);
    expect(energy(0.05, 0.15) - energy(1.0, 1.1)).toBeLessThan(35);
    expect(left.slice(0, Math.round(0.012 * sr)).every((x) => x === 0)).toBe(true);
  });

  it('macht Rauschen schleifbar ohne Sprung', () => {
    const fade = 400;
    const raw = noiseData('pink', 4000 + fade, 3);
    const loop = loopable(raw, fade);
    expect(loop).toHaveLength(4000);
    // Ende → Anfang ist genau die Fortsetzung des Rohsignals.
    expect(loop[0]).toBeCloseTo(raw[4000] ?? 0, 6);
    expect(loop[3999]).toBeCloseTo(raw[3999] ?? 0, 6);
    expect(() => loopable(raw.subarray(0, 500), 300)).toThrow();
  });

  it('misst Leistung in dB', () => {
    expect(meanSquareDb([new Float32Array([1, -1, 1, -1])])).toBeCloseTo(0, 6);
    expect(meanSquareDb([new Float32Array([0.5, 0.5])])).toBeCloseTo(-6.02, 2);
    expect(meanSquareDb([new Float32Array(4)])).toBe(-120);
  });
});

describe('Begleit-Loop', () => {
  it('hat zwei Takte mit Schlagzeug, Bass und Akkorden in ihren Lagen', () => {
    const rng = createRng(5);
    for (let i = 0; i < 50; i++) {
      const { music, tempo } = mixLoop(rng);
      expect(music.length).toBe(LOOP_BEATS);
      expect(tempo).toBeGreaterThanOrEqual(92);
      expect(tempo).toBeLessThanOrEqual(112);
      const voices = new Set(music.notes.map((n) => n.voice));
      expect([...voices].sort()).toEqual(['bass', 'epiano', 'hihat', 'kick', 'snare']);
      for (const n of music.notes) {
        expect(n.beat + n.beats).toBeLessThanOrEqual(LOOP_BEATS);
        if (n.voice === 'bass') {
          expect(n.pitch).toBeGreaterThanOrEqual(36);
          expect(n.pitch).toBeLessThanOrEqual(59);
        }
        if (n.voice === 'epiano') {
          expect(n.pitch).toBeGreaterThanOrEqual(60);
          expect(n.pitch).toBeLessThan(72);
        }
      }
      expect(music.notes.filter((n) => n.voice === 'hihat')).toHaveLength(16);
      expect(music.notes.filter((n) => n.voice === 'snare').map((n) => n.beat)).toEqual([
        1, 3, 5, 7,
      ]);
    }
  });
});
