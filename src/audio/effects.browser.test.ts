import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { mixLoop } from '@/exercises/eng/loop';
import { hasNaN, maxSlope, peak, rms, toDb } from '@/test/audio-analysis';
import { OCTAVE_Q, type AbSide, type AbTask, type EffectSpec } from './effects';
import { connectEffects } from './effects-graph';
import { AB_SOURCE_PEAK, AudioEngine } from './engine';

const SR = 44100;

function engineFor(seconds: number) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
  const engine = new AudioEngine(ctx, { volumes: { music: 1, metronome: 1, feedback: 1 } });
  return { ctx, engine };
}

/** Eine Seite eines Vergleichs offline hören. */
async function renderSide(task: AbTask, side: AbSide, seconds = 2) {
  const { ctx, engine } = engineFor(seconds);
  const prepared = await engine.prepareAB(task);
  engine.playAB(prepared, task, { side, seconds, at: 0 });
  return { buffer: await ctx.startRendering(), prepared };
}

/** Leistung um `center` (± eine Sechsteloktave, Goertzel an neun Stellen) in dB. */
function bandDb(data: Float32Array, center: number, from: number, to: number): number {
  const start = Math.floor(from * SR);
  const end = Math.floor(to * SR);
  let total = 0;
  const points = 9;
  for (let k = 0; k < points; k++) {
    const f = center * Math.pow(2, (k / (points - 1) - 0.5) / 3);
    const w = (2 * Math.PI * f) / SR;
    const coeff = 2 * Math.cos(w);
    let s1 = 0;
    let s2 = 0;
    for (let i = start; i < end; i++) {
      const s0 = (data[i] ?? 0) + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    total += s1 * s1 + s2 * s2 - coeff * s1 * s2;
  }
  return 10 * Math.log10(total / points);
}

const noise = (b: EffectSpec[], matchLoudness = false): AbTask => ({
  source: { kind: 'noise' },
  a: [],
  b,
  matchLoudness,
});

describe('A/B-Vergleich', () => {
  it('rosa Rauschen läuft als Schleife mit −12 dBFS Spitze', async () => {
    const { buffer } = await renderSide(noise([]), 'a', 6);
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer, 0.5, 5.5)).toBeGreaterThan(AB_SOURCE_PEAK * 0.6);
    // Master 0,9 und der Ausgleich des Limiters (+2,3 dB) liegen dahinter.
    expect(peak(buffer)).toBeLessThanOrEqual(AB_SOURCE_PEAK * 1.2);
    // Über die Schleifengrenze (4 s) kein Pegelsprung.
    const data = buffer.getChannelData(0);
    expect(Math.abs(toDb(rms(data, 3.8, 4.0, SR)) - toDb(rms(data, 4.0, 4.2, SR)))).toBeLessThan(2);
  });

  it('EQ hebt das gewählte Oktavband um etwa 9 dB, andere Bänder bleiben', async () => {
    const task = noise([{ type: 'eq', freq: 1000, gainDb: 9, q: OCTAVE_Q }]);
    const a = (await renderSide(task, 'a')).buffer.getChannelData(0);
    const b = (await renderSide(task, 'b')).buffer.getChannelData(0);
    const at = (f: number) => bandDb(b, f, 0.5, 1.5) - bandDb(a, f, 0.5, 1.5);
    expect(at(1000)).toBeGreaterThan(7.5);
    expect(at(1000)).toBeLessThan(9.5);
    expect(Math.abs(at(125))).toBeLessThan(1);
    expect(Math.abs(at(8000))).toBeLessThan(1);
  });

  it('EQ-Absenkung nimmt das Band heraus', async () => {
    const task = noise([{ type: 'eq', freq: 250, gainDb: -12, q: OCTAVE_Q }]);
    const a = (await renderSide(task, 'a')).buffer.getChannelData(0);
    const b = (await renderSide(task, 'b')).buffer.getChannelData(0);
    expect(bandDb(b, 250, 0.5, 1.5) - bandDb(a, 250, 0.5, 1.5)).toBeLessThan(-9);
    expect(Math.abs(bandDb(b, 4000, 0.5, 1.5) - bandDb(a, 4000, 0.5, 1.5))).toBeLessThan(1);
  });

  it('Pegel: +6 dB auf B', async () => {
    const task = noise([{ type: 'gain', db: 6 }]);
    const a = (await renderSide(task, 'a')).buffer.getChannelData(0);
    const b = (await renderSide(task, 'b')).buffer.getChannelData(0);
    expect(toDb(rms(b, 0.5, 1.5, SR)) - toDb(rms(a, 0.5, 1.5, SR))).toBeCloseTo(6, 0);
  });

  it('Panorama: rechts ist rechts', async () => {
    const { buffer } = await renderSide(noise([{ type: 'pan', pan: 0.8 }]), 'b');
    const left = toDb(rms(buffer.getChannelData(0), 0.5, 1.5, SR));
    const right = toDb(rms(buffer.getChannelData(1), 0.5, 1.5, SR));
    expect(right - left).toBeGreaterThan(10);
  });

  it('Umschalten blendet in 10 ms über, ohne Knacksen', async () => {
    const { ctx, engine } = engineFor(2);
    const task = noise([{ type: 'gain', db: -12 }]);
    const prepared = await engine.prepareAB(task);
    const handle = engine.playAB(prepared, task, {
      steps: [
        { side: 'a', seconds: 1 },
        { side: 'b', seconds: 0.9 },
      ],
      at: 0,
    });
    expect(handle.switches.map((s) => s.side)).toEqual(['a', 'b']);
    const buffer = await ctx.startRendering();
    const data = buffer.getChannelData(0);
    // Vergleich mit derselben Stelle nur auf Seite A.
    const reference = (await renderSide(task, 'a', 2)).buffer.getChannelData(0);
    const level = (d: Float32Array, from: number, to: number) => toDb(rms(d, from, to, SR));
    expect(level(data, 0.5, 0.99) - level(reference, 0.5, 0.99)).toBeCloseTo(0, 1);
    expect(level(data, 1.02, 1.5) - level(reference, 1.02, 1.5)).toBeCloseTo(-12, 1);
    // Rund um den Wechsel nicht lauter als vorher und keine steileren Flanken als im Rauschen.
    expect(peak(buffer, 0.99, 1.02)).toBeLessThanOrEqual(peak(buffer, 0.5, 0.99) * 1.01);
    expect(maxSlope(buffer, 0.99, 1.02)).toBeLessThanOrEqual(maxSlope(buffer, 0.5, 0.99) * 1.01);
    // Ende ausgeblendet (der Limiter verzögert um 6 ms).
    expect(peak(buffer, 1.92, 2)).toBeLessThan(0.001);
  });

  it('Umschalten während des Vorspiels wechselt ins freie Hören und verlängert', async () => {
    const { ctx, engine } = engineFor(3);
    const task = noise([{ type: 'gain', db: -12 }]);
    const prepared = await engine.prepareAB(task);
    const handle = engine.playAB(prepared, task, {
      steps: [
        { side: 'a', seconds: 1 },
        { side: 'b', seconds: 1 },
      ],
      at: 0,
    });
    let switched: boolean | null = null;
    void ctx.suspend(0.5).then(() => {
      switched = handle.setSide('b');
      void ctx.resume();
    });
    const buffer = await ctx.startRendering();
    expect(switched).toBe(true);
    expect(handle.side()).toBe('b');
    expect(handle.endTime).toBeGreaterThan(30);
    const data = buffer.getChannelData(0);
    const reference = (await renderSide(task, 'a', 3)).buffer.getChannelData(0);
    const level = (from: number, to: number) =>
      toDb(rms(data, from, to, SR)) - toDb(rms(reference, from, to, SR));
    expect(level(0.1, 0.49)).toBeCloseTo(0, 1);
    // Ab dem Umschalten B; der geplante Wechsel zurück nach A und das Ende entfallen.
    expect(level(0.53, 0.99)).toBeCloseTo(-12, 1);
    expect(level(1.05, 1.95)).toBeCloseTo(-12, 1);
    expect(level(2.05, 2.95)).toBeCloseTo(-12, 1);
    expect(maxSlope(buffer, 0.49, 0.53)).toBeLessThanOrEqual(maxSlope(buffer, 0.1, 0.49) * 1.01);
  });

  it('Umschalten nach dem Ende geht nicht: Dann startet die Oberfläche neu', async () => {
    const { ctx, engine } = engineFor(1.5);
    const task = noise([]);
    const prepared = await engine.prepareAB(task);
    const handle = engine.playAB(prepared, task, { side: 'a', seconds: 1, at: 0 });
    let switched: boolean | null = null;
    void ctx.suspend(1.2).then(() => {
      switched = handle.setSide('b');
      void ctx.resume();
    });
    await ctx.startRendering();
    expect(switched).toBe(false);
  });

  it('Kompression: lautheitsangeglichen, aber mit kleineren Spitzen', async () => {
    const { music, tempo } = mixLoop(createRng(3));
    const task: AbTask = {
      source: { kind: 'loop', music, tempo },
      a: [],
      b: [{ type: 'compress', threshold: -30, ratio: 8, knee: 3, attack: 0.003, release: 0.15 }],
      matchLoudness: true,
    };
    const a = await renderSide(task, 'a', 5);
    const b = await renderSide(task, 'b', 5);
    // Der Kompressor ändert den Pegel (Web Audio gleicht selbst nach); der Ausgleich korrigiert das.
    expect(Math.abs(toDb(a.prepared.trims.b))).toBeGreaterThan(1);
    const level = (buf: AudioBuffer) => toDb(rms(buf.getChannelData(0), 0.5, 4.5, SR));
    expect(Math.abs(level(a.buffer) - level(b.buffer))).toBeLessThan(1.5);
    const crest = (buf: AudioBuffer) => toDb(peak(buf, 0.5, 4.5)) - level(buf);
    expect(crest(a.buffer) - crest(b.buffer)).toBeGreaterThan(2);
  });

  it('Loop: zwei Takte im richtigen Tempo, schließt ohne Sprung', async () => {
    const { music, tempo } = mixLoop(createRng(8));
    const { engine } = engineFor(1);
    const buffer = await engine.renderLoop(music, tempo);
    expect(buffer.duration).toBeCloseTo((8 * 60) / tempo, 3);
    expect(peak(buffer)).toBeCloseTo(AB_SOURCE_PEAK, 3);
    const data = buffer.getChannelData(0);
    let biggest = 0;
    for (let i = 1; i < data.length; i++) {
      biggest = Math.max(biggest, Math.abs((data[i] ?? 0) - (data[i - 1] ?? 0)));
    }
    expect(Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0))).toBeLessThanOrEqual(biggest);
  });
});

describe('Effekte einzeln', () => {
  async function throughEffects(specs: EffectSpec[], seconds: number, input: 'impulse' | 'sine') {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
    let source: AudioScheduledSourceNode;
    if (input === 'impulse') {
      const buffer = ctx.createBuffer(1, 64, SR);
      buffer.getChannelData(0)[0] = 1;
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      source = node;
    } else {
      const osc = ctx.createOscillator();
      osc.frequency.value = 220;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      osc.connect(gain);
      source = osc;
      const { output } = connectEffects(ctx, specs, gain);
      output.connect(ctx.destination);
      source.start(0);
      return ctx.startRendering();
    }
    const { output } = connectEffects(ctx, specs, source);
    output.connect(ctx.destination);
    source.start(0);
    return ctx.startRendering();
  }

  it('Hall: langer Hall klingt deutlich länger nach als kurzer', async () => {
    const tail = async (seconds: number) => {
      const buffer = await throughEffects([{ type: 'reverb', mix: 0.5, seconds }], 3, 'impulse');
      return toDb(rms(buffer.getChannelData(0), 0.8, 1.2, SR));
    };
    expect((await tail(3)) - (await tail(0.6))).toBeGreaterThan(20);
  });

  it('Verzerrung erzeugt Obertöne, sauber bleibt sauber', async () => {
    const harmonic = (data: Float32Array) =>
      bandDb(data, 660, 0.2, 0.7) - bandDb(data, 220, 0.2, 0.7);
    const clean = await throughEffects([], 1, 'sine');
    const dirty = await throughEffects([{ type: 'distort', drive: 8, mix: 1 }], 1, 'sine');
    expect(harmonic(clean.getChannelData(0))).toBeLessThan(-50);
    expect(harmonic(dirty.getChannelData(0))).toBeGreaterThan(-20);
    expect(hasNaN(dirty)).toBe(false);
  });
});
