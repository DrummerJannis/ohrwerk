import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import {
  centsOff,
  hzToMidi,
  midiToHz,
  nearestPitch,
  segmentNotes,
  shiftIntoRange,
  smoothTrack,
  stableNote,
  voiceRangeOf,
  voiceTypeOf,
  type PitchFrame,
  type SungNote,
} from './analysis';
import { createDetector, FRAME_SIZE, trackSamples } from './detector';
import { matchFree, matchFreeJoined, matchTimed, toneGroups } from './match';

const SR = 44100;

interface Part {
  /** MIDI-Ton; null = Stille. */
  midi: number | null;
  /** Dauer in Sekunden. */
  dur: number;
  /** Vibrato: Tiefe in Cent (±), 5,5 Hz. */
  vibrato?: number;
  /** Schleifer: beginnt so viele Cent zu tief und gleitet in 0,1 s hinein. */
  scoop?: number;
  /** Nur Grundton (Sinus) statt stimmähnlicher Obertöne. */
  sine?: boolean;
}

/** Synthetische Stimme: Grundton mit Obertönen (1/k), weichen Einsätzen und leisem Rauschen. */
function synth(parts: readonly Part[], noise = 0.003, seed = 7): Float32Array {
  const total = Math.round(parts.reduce((s, p) => s + p.dur, 0) * SR);
  const out = new Float32Array(total);
  const rng = createRng(seed);
  let at = 0;
  for (const part of parts) {
    const n = Math.round(part.dur * SR);
    if (part.midi !== null) {
      let phase = 0;
      for (let i = 0; i < n; i++) {
        const time = i / SR;
        let cents = 0;
        if (part.vibrato) cents += part.vibrato * Math.sin(2 * Math.PI * 5.5 * time);
        if (part.scoop && time < 0.1) cents -= part.scoop * (1 - time / 0.1);
        const hz = midiToHz(part.midi + cents / 100);
        phase += (2 * Math.PI * hz) / SR;
        const env = Math.min(1, i / (0.02 * SR), (n - i) / (0.02 * SR));
        let v = 0;
        const harmonics = part.sine ? 1 : 8;
        for (let k = 1; k <= harmonics; k++) v += Math.sin(k * phase) / k;
        out[at + i] = 0.3 * env * v;
      }
    }
    at += n;
  }
  for (let i = 0; i < total; i++) out[i] = (out[i] ?? 0) + noise * (rng.next() * 2 - 1);
  return out;
}

const notesOf = (samples: Float32Array) => segmentNotes(smoothTrack(trackSamples(samples, SR)));

describe('Tonhöhe: Umrechnung', () => {
  it('Hz ↔ MIDI mit Stimmung, nächster Ton und Cent', () => {
    expect(hzToMidi(440)).toBeCloseTo(69, 6);
    expect(hzToMidi(261.6256)).toBeCloseTo(60, 3);
    expect(hzToMidi(443, 443)).toBeCloseTo(69, 6);
    expect(midiToHz(57)).toBeCloseTo(220, 6);
    expect(nearestPitch(60.23)).toEqual({ midi: 60, cents: 23 });
    expect(nearestPitch(60.71)).toEqual({ midi: 61, cents: -29 });
  });

  it('Cent-Abweichung, wahlweise unabhängig von der Oktave', () => {
    expect(centsOff(60.2, 60)).toBeCloseTo(20, 6);
    expect(centsOff(48.1, 60)).toBeCloseTo(-1190, 6);
    expect(centsOff(48.1, 60, true)).toBeCloseTo(10, 6);
    expect(centsOff(72, 60, true)).toBeCloseTo(0, 6);
    expect(centsOff(66, 60, true)).toBeCloseTo(-600, 6);
  });
});

describe('Tonhöhe: Erkennung mit pitchy', () => {
  it('Sinus, Stimme mit Obertönen und tiefe Männerstimme ohne Oktavfehler', () => {
    const detector = createDetector();
    for (const [midi, sine] of [
      [57, true],
      [69, false],
      [45, false],
      [40, false],
      [79, false],
    ] as const) {
      const samples = synth([{ midi, dur: 0.2, sine }]);
      const found = detector.detect(samples.subarray(2000, 2000 + FRAME_SIZE), SR);
      expect(found, `MIDI ${String(midi)}`).not.toBeNull();
      expect(hzToMidi(found?.hz ?? 0)).toBeCloseTo(midi, 1);
    }
  });

  it('Stille und Rauschen ergeben keinen Ton', () => {
    const detector = createDetector();
    const silence = new Float32Array(FRAME_SIZE);
    expect(detector.detect(silence, SR)).toBeNull();
    const noise = synth([{ midi: null, dur: 0.1 }], 0.2);
    expect(detector.detect(noise.subarray(0, FRAME_SIZE), SR)).toBeNull();
    expect(detector.level(noise.subarray(0, FRAME_SIZE))).toBeGreaterThan(0.05);
  });
});

describe('Tonhöhe: Glätten und Zerlegen', () => {
  it('drei Töne mit Pausen: Tonhöhen auf wenige Cent genau', () => {
    const notes = notesOf(
      synth([
        { midi: 60, dur: 0.5 },
        { midi: null, dur: 0.15 },
        { midi: 64, dur: 0.5 },
        { midi: null, dur: 0.15 },
        { midi: 67, dur: 0.5 },
      ]),
    );
    expect(notes.map((n) => Math.round(n.midi))).toEqual([60, 64, 67]);
    for (const [i, target] of [60, 64, 67].entries()) {
      expect(Math.abs(centsOff(notes[i]?.midi ?? 0, target))).toBeLessThan(5);
    }
    expect(notes[1]?.start ?? 0).toBeGreaterThan(0.6);
    expect(notes[1]?.start ?? 0).toBeLessThan(0.75);
  });

  it('gebunden (ohne Pause), mit Vibrato und Schleifer: trotzdem einzelne, richtige Töne', () => {
    const notes = notesOf(
      synth([
        { midi: 57, dur: 0.6, vibrato: 30 },
        { midi: 59, dur: 0.6, vibrato: 30, scoop: 80 },
        { midi: 61, dur: 0.6, vibrato: 30, scoop: 80 },
        { midi: 57, dur: 0.8, vibrato: 30 },
      ]),
    );
    expect(notes.map((n) => Math.round(n.midi))).toEqual([57, 59, 61, 57]);
    for (const n of notes) expect(Math.abs(centsOff(n.midi, Math.round(n.midi)))).toBeLessThan(12);
  });

  it('Vibrato teilt keinen Ton, kurze Störungen verschwinden', () => {
    const vib = notesOf(synth([{ midi: 64, dur: 1.2, vibrato: 45 }]));
    expect(vib).toHaveLength(1);
    const frames: PitchFrame[] = Array.from({ length: 60 }, (_, i) => ({
      t: i / 60,
      midi: i === 20 ? 72 : i === 40 || i === 41 ? 61 : i > 50 && i < 53 ? null : 60,
    }));
    const smooth = smoothTrack(frames);
    expect(smooth[20]?.midi).toBeCloseTo(60, 6);
    expect(segmentNotes(smooth)).toHaveLength(1);
    // Ein einzelner Messpunkt in der Stille ist kein Ton.
    const blip: PitchFrame[] = Array.from({ length: 30 }, (_, i) => ({
      t: i / 60,
      midi: i === 10 ? 60 : null,
    }));
    expect(segmentNotes(smoothTrack(blip))).toEqual([]);
  });

  it('zu kurze Töne werden verworfen, kurze Lücken überbrückt', () => {
    const frames = (spec: [number | null, number][]) => {
      const out: PitchFrame[] = [];
      let t = 0;
      for (const [midi, count] of spec) {
        for (let i = 0; i < count; i++) out.push({ t: (t += 1 / 60), midi });
      }
      return out;
    };
    expect(segmentNotes(frames([[60, 5]]))).toEqual([]);
    expect(
      segmentNotes(
        frames([
          [60, 30],
          [null, 4],
          [60, 30],
        ]),
      ),
    ).toHaveLength(1);
    expect(
      segmentNotes(
        frames([
          [60, 30],
          [null, 12],
          [60, 30],
        ]),
      ),
    ).toHaveLength(2);
  });
});

describe('Tonhöhe: Bewertung', () => {
  const sung = (...midis: number[]): SungNote[] =>
    midis.map((midi, i) => ({ start: i * 0.6, end: i * 0.6 + 0.5, midi }));
  const tol50 = { tolerance: 50, octave: false };

  it('frei: richtig, ein falscher Ton, ein fehlender Ton', () => {
    const ok = matchFree([60, 64, 67], sung(60.1, 63.8, 67.2), tol50);
    expect(ok.correct).toBe(true);
    expect(ok.notes.map((n) => n.cents)).toEqual([10, -20, 20]);
    const wrong = matchFree([60, 64, 67], sung(60, 65, 67), tol50);
    expect(wrong.correct).toBe(false);
    expect(wrong.score).toBeCloseTo(2 / 3, 6);
    expect(wrong.notes[1]?.pitchOk).toBe(false);
    const missing = matchFree([60, 64, 67], sung(60, 67), tol50);
    expect(missing.notes.map((n) => n.sung === null)).toEqual([false, true, false]);
    expect(missing.score).toBeCloseTo(2 / 3, 6);
  });

  it('frei: zusätzliche kurze Töne stören nicht, Toleranz 25 ist strenger', () => {
    const extra = matchFree([60, 64], sung(60, 62.3, 64), tol50);
    expect(extra.correct).toBe(true);
    expect(extra.extra).toBe(1);
    expect(matchFree([60], sung(60.35), tol50).correct).toBe(true);
    expect(matchFree([60], sung(60.35), { tolerance: 25, octave: false }).correct).toBe(false);
    expect(matchFree([60], [], tol50)).toMatchObject({ correct: false, score: 0 });
  });

  it('Oktave egal: Männerstimme eine Oktave tiefer', () => {
    expect(matchFree([64, 67], sung(52.1, 55), tol50).correct).toBe(false);
    const folded = matchFree([64, 67], sung(52.1, 55), { tolerance: 50, octave: true });
    expect(folded.correct).toBe(true);
    expect(folded.notes[0]?.cents).toBe(10);
  });

  it('Lieder (D-152): gleiche Töne hintereinander zählen als einer', () => {
    expect(toneGroups([67, 67, 69, 69, 69, 67])).toEqual([
      { midi: 67, count: 2 },
      { midi: 69, count: 3 },
      { midi: 67, count: 1 },
    ]);
    expect(toneGroups([])).toEqual([]);
    const targets = [67, 67, 69, 69, 69, 67];
    // In einem Atemzug: drei Töne für sechs Ziele.
    expect(matchFree(targets, sung(67, 69, 67), tol50).correct).toBe(false);
    const legato = matchFreeJoined(targets, sung(67.1, 68.8, 67), tol50);
    expect(legato.correct).toBe(true);
    expect(legato.notes).toHaveLength(6);
    expect(legato.notes.map((n) => n.index)).toEqual([0, 0, 1, 1, 1, 2]);
    expect(legato.notes.map((n) => n.cents)).toEqual([10, 10, -20, -20, -20, 0]);
    // Abgesetzt: Die Wiederholungen sind zusätzliche Töne, das Ergebnis bleibt richtig.
    const detached = matchFreeJoined(targets, sung(67, 67, 69, 69, 69, 67), tol50);
    expect(detached.correct).toBe(true);
    expect(detached.extra).toBe(3);
    // Ein falscher Ton in einer Wiederholung trifft die ganze Gruppe.
    const wrong = matchFreeJoined(targets, sung(67, 70, 67), tol50);
    expect(wrong.correct).toBe(false);
    expect(wrong.notes.map((n) => n.pitchOk)).toEqual([true, true, false, false, false, true]);
    expect(wrong.score).toBeCloseTo(3 / 6, 6);
    // Fehlt eine Gruppe, fehlen alle ihre Töne.
    const missing = matchFreeJoined(targets, sung(67, 67), tol50);
    expect(missing.notes.map((n) => n.sung === null)).toEqual([
      false,
      false,
      true,
      true,
      true,
      false,
    ]);
    expect(matchFreeJoined([60, 62], [], tol50)).toMatchObject({ correct: false, score: 0 });
  });

  it('mit Metronom: Einsatz in ms, zu spät zählt halb', () => {
    const targets = [
      { midi: 60, start: 0, duration: 0.5 },
      { midi: 62, start: 0.5, duration: 0.5 },
      { midi: 64, start: 1, duration: 1 },
    ];
    const onTime: SungNote[] = [
      { start: 0.02, end: 0.48, midi: 60 },
      { start: 0.53, end: 0.97, midi: 62.1 },
      { start: 0.98, end: 1.9, midi: 63.9 },
    ];
    const good = matchTimed(targets, onTime, { ...tol50, timing: 150 });
    expect(good.correct).toBe(true);
    expect(good.notes.map((n) => n.onsetMs)).toEqual([20, 30, -20]);
    const late: SungNote[] = [
      { start: 0.02, end: 0.48, midi: 60 },
      { start: 0.75, end: 0.97, midi: 62 },
      { start: 1.0, end: 1.9, midi: 64 },
    ];
    const lateResult = matchTimed(targets, late, { ...tol50, timing: 150 });
    expect(lateResult.notes[1]).toMatchObject({ pitchOk: true, timeOk: false, onsetMs: 250 });
    expect(lateResult.score).toBeCloseTo(2.5 / 3, 6);
    const silent = matchTimed(targets, [], { ...tol50, timing: 150 });
    expect(silent.score).toBe(0);
  });
});

describe('Stimmumfang', () => {
  it('längster ruhiger Ton, Umfang mindestens eine Quinte', () => {
    expect(
      stableNote([
        { start: 0, end: 0.3, midi: 50 },
        { start: 0.5, end: 1.6, midi: 47.8 },
      ]),
    ).toBe(48);
    expect(stableNote([{ start: 0, end: 0.3, midi: 50 }])).toBeNull();
    expect(voiceRangeOf(67, 48)).toEqual({ low: 48, high: 67 });
    expect(voiceRangeOf(60, 64)).toBeNull();
    expect(voiceTypeOf({ low: 40, high: 60 })).toBe('bass');
    expect(voiceTypeOf({ low: 43, high: 64 })).toBe('baritone');
    expect(voiceTypeOf({ low: 48, high: 67 })).toBe('tenor');
    expect(voiceTypeOf({ low: 53, high: 74 })).toBe('alto');
    expect(voiceTypeOf({ low: 57, high: 77 })).toBe('mezzo');
    expect(voiceTypeOf({ low: 60, high: 81 })).toBe('soprano');
  });

  it('Transposition: mittig in den Umfang, zu lange Folgen zentriert', () => {
    const range = { low: 48, high: 67 };
    // C-Dur-Tonleiter 60–72 in 48–67 (Mitte 51,5): 52–64.
    expect(shiftIntoRange(60, 72, range)).toBe(-8);
    expect(shiftIntoRange(40, 45, range)).toBe(15);
    // 24 Halbtöne in 19: zentriert, ragt je 2–3 Halbtöne heraus.
    const shift = shiftIntoRange(60, 84, range);
    expect(60 + shift).toBeLessThan(48);
    expect(84 + shift).toBeGreaterThan(67);
  });
});
