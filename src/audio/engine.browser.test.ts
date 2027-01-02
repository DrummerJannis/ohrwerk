import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { generateCadence, chordVoices } from '@/generators/cadence';
import { placeVoicing, voicingKindsFor, voicingShape } from '@/generators/voicing';
import { scaleModeOverDrone } from '@/exercises/scales/mode-over-drone';
import { degreeSequence } from '@/exercises/degrees/sequence';
import { byEarMelody, melodyWithChord } from '@/exercises/by-ear/melody';
import { rhythmDictation } from '@/exercises/rhythm/dictation';
import { meterItem, meterMusical, rhythmMeter } from '@/exercises/rhythm/meter';
import {
  polyItem,
  polyMusical,
  polyTapTask,
  rhythmPolyrhythm,
} from '@/exercises/rhythm/polyrhythm';
import {
  rhythmSubdivision,
  subdivisionItem,
  subdivisionMusical,
} from '@/exercises/rhythm/subdivision';
import { rhythmSwing, SWING_FEELS, swingItem, swingMusical } from '@/exercises/rhythm/swing';
import { rhythmTempo, tempoGroove, tempoItem } from '@/exercises/rhythm/tempo';
import { rhythmMusical } from '@/exercises/rhythm/shared';
import { rhythmTiming, TIMING_KINDS, timingBacking, timingItem } from '@/exercises/rhythm/timing';
import { harmonyChordDegree } from '@/exercises/harmony/chord-degree';
import { harmonyChromatic } from '@/exercises/harmony/chromatic';
import { harmonyModulation } from '@/exercises/harmony/modulation';
import { harmonyBassline } from '@/exercises/harmony/lines';
import { harmonyProgression } from '@/exercises/harmony/progression';
import { degreeSingle } from '@/exercises/degrees/single';
import { keysUpTo, midiOf } from '@/theory';
import {
  fundamentalNear,
  hasNaN,
  kWeightedLevel,
  maxSlope,
  onsets,
  peak,
  powerAt,
  rms,
  toDb,
} from '@/test/audio-analysis';
import { onActivity } from './activity';
import { AudioEngine, CEILING, LIMITER_DELAY } from './engine';
import { PIANO_SAMPLE_NAMES } from './instruments/piano';
import { SINE_PARTIALS } from './instruments/synths';
import { metronomeBar } from './metronome-pattern';
import {
  chordMusical,
  progressionMusical,
  render,
  toneMusical,
  type Musical,
  type PlaybackPlan,
} from './plan';
import { PITCHED_VOICES, type PitchedVoice } from './types';

const SR = 44100;

async function fetchSample(name: string): Promise<ArrayBuffer> {
  const res = await fetch(`/samples/piano/${name}.mp3`);
  if (!res.ok) throw new Error(`${name}: ${String(res.status)}`);
  return res.arrayBuffer();
}

/** Rendert offline; `build` plant Töne auf der Engine. */
async function renderOffline(
  seconds: number,
  build: (engine: AudioEngine, ctx: OfflineAudioContext) => void | Promise<void>,
  options: { a4?: number; piano?: boolean } = {},
): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
  const engine = new AudioEngine(ctx, {
    a4: options.a4 ?? 440,
    volumes: { music: 1, metronome: 1, feedback: 1 },
  });
  if (options.piano) await engine.loadPiano(fetchSample);
  await build(engine, ctx);
  return ctx.startRendering();
}

function playPlan(plan: PlaybackPlan, at = 0.05) {
  return (engine: AudioEngine) => {
    engine.play(plan, { at });
  };
}

describe('Klavier-Samples', () => {
  it('laden vollständig und haben kurzen Vorlauf', async () => {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const engine = new AudioEngine(ctx);
    const progress: number[] = [];
    const state = await engine.loadPiano(fetchSample, (loaded) => progress.push(loaded));
    expect(state).toBe('ready');
    expect(engine.pianoSampleCount).toBe(PIANO_SAMPLE_NAMES.length);
    expect(progress.at(-1)).toBe(PIANO_SAMPLE_NAMES.length);
  });

  it('fallen auf das Synth-Klavier zurück, wenn nichts lädt', async () => {
    const ctx = new OfflineAudioContext(1, SR, SR);
    const engine = new AudioEngine(ctx);
    const state = await engine.loadPiano(() => Promise.reject(new Error('offline')));
    expect(state).toBe('fallback');
    const buffer = await renderOffline(1, playPlan(render(toneMusical(60, 1))));
    expect(peak(buffer)).toBeGreaterThan(0.01);
  });
});

describe('Pegel', () => {
  for (const voice of PITCHED_VOICES) {
    it(`${voice}: 8-stimmiger Akkord bleibt unter −1 dBFS und ohne NaN`, async () => {
      const low = voice === 'bass' ? 28 : 40;
      const pitches = [0, 4, 7, 11, 14, 17, 21, 24].map((x) => low + x);
      const plan = render(chordMusical(pitches, 3), { voice, velocity: 1, tempo: 60 });
      const buffer = await renderOffline(4.5, playPlan(plan), { piano: voice === 'piano' });
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(peak(buffer)).toBeGreaterThan(0.05);
    });
  }

  it('Schlagzeug und Rauschen gleichzeitig bleiben unter −1 dBFS', async () => {
    const plan: PlaybackPlan = {
      duration: 1,
      events: (
        ['kick', 'snare', 'hihat', 'clickAccent', 'woodblock', 'noisePink', 'noiseWhite'] as const
      ).map((voice) => ({
        at: 0,
        dur: 0.5,
        pitch: 60,
        vel: 1,
        voice,
      })),
    };
    const buffer = await renderOffline(1.5, playPlan(plan));
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
  });
});

/**
 * „Tonhöhen-Klarheit“ wie beim McLeod-Verfahren: das größte normierte Autokorrelations-Maximum
 * nach dem ersten Nulldurchgang. Ein Ton liegt nahe 1, gefiltertes Rauschen deutlich darunter.
 */
function pitchClarity(buffer: AudioBuffer, from: number, windowSize = 2048): number {
  const data = buffer.getChannelData(0);
  const start = Math.floor(from * buffer.sampleRate);
  const frame = data.subarray(start, start + windowSize);
  const corr = (lag: number) => {
    let num = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + lag < frame.length; i++) {
      const a = frame[i] ?? 0;
      const b = frame[i + lag] ?? 0;
      num += a * b;
      e1 += a * a;
      e2 += b * b;
    }
    return num / Math.sqrt(e1 * e2 || 1);
  };
  let lag = 1;
  while (lag < windowSize / 2 && corr(lag) > 0) lag++;
  let best = 0;
  for (; lag < windowSize / 2; lag++) best = Math.max(best, corr(lag));
  return best;
}

/** Zeitpunkt (s) des lautesten Fensters, damit die Analyse dort ansetzt, wo der Klang steht. */
function loudestAt(buffer: AudioBuffer, step = 0.005): number {
  let best = 0;
  let at = 0;
  for (let t = 0; t + step < buffer.duration; t += step) {
    const p = peak(buffer, t, t + step);
    if (p > best) {
      best = p;
      at = t;
    }
  }
  return at;
}

describe('Rückmelde-Klänge', () => {
  for (const voice of ['cueRight', 'cueWrong', 'cueStreak', 'cueDone'] as const) {
    it(`${voice}: kurz, hörbar, leiser als Musik und ohne Tonhöhe`, async () => {
      const plan: PlaybackPlan = {
        duration: 0.3,
        events: [{ at: 0, dur: 0.05, pitch: 60, vel: 1, voice }],
      };
      const buffer = await renderOffline(1, playPlan(plan));
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeGreaterThan(0.05);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      // Nach gut einer halben Sekunde ist alles verklungen.
      expect(peak(buffer, 0.6, 1)).toBeLessThan(0.001);
      // Leiser als ein Klavierton mit derselben Anschlagstärke.
      const piano = await renderOffline(1, playPlan(render(toneMusical(60, 0.5), { velocity: 1 })));
      expect(await kWeightedLevel(buffer, 0, 0.5)).toBeLessThan(
        (await kWeightedLevel(piano, 0, 0.5)) - 3,
      );
      // Keine Tonhöhe, die als Bezugston dienen könnte.
      const clarity = pitchClarity(buffer, loudestAt(buffer));
      expect(clarity).toBeLessThan(0.5);
    });
  }

  it('Vergleich: ein Sinuston hat eine klare Tonhöhe', async () => {
    const buffer = await renderOffline(
      1,
      playPlan(render(toneMusical(72, 0.5), { voice: 'sine' })),
    );
    expect(pitchClarity(buffer, 0.2)).toBeGreaterThan(0.9);
  });
});

describe('Knackser', () => {
  /** Weich ausblenden heißt: die Steigung wächst beim Loslassen/Abbrechen nicht über die des Klangs davor. */
  function assertSmooth(buffer: AudioBuffer, t: number, label: string) {
    const before = maxSlope(buffer, t - 0.04, t - 0.002);
    const after = maxSlope(buffer, t, t + 0.05);
    expect(
      after,
      `${label}: Steigung ${after.toFixed(4)} nach ${t.toFixed(3)} s vs. ${before.toFixed(4)} davor`,
    ).toBeLessThanOrEqual(before * 1.5 + 1e-4);
  }

  for (const voice of PITCHED_VOICES) {
    it(`${voice}: Loslassen und Abbrechen ohne Sprung`, async () => {
      const pitch = voice === 'bass' ? 40 : 45;
      // Ton 1: normal loslassen nach 0,6 s
      const released = await renderOffline(
        2,
        (engine) => {
          engine.play(
            { duration: 0.6, events: [{ at: 0, dur: 0.6, pitch, vel: 0.8, voice }] },
            { at: 0.1 },
          );
        },
        { piano: voice === 'piano' },
      );
      assertSmooth(released, 0.7, `${voice} Loslassen`);

      // Ton 2: nach 0,5 s mitten im Klang abbrechen
      const cancelled = await renderOffline(
        2,
        async (engine, ctx) => {
          const handle = engine.play(
            { duration: 1.5, events: [{ at: 0, dur: 1.5, pitch, vel: 0.8, voice }] },
            { at: 0.1 },
          );
          void ctx.suspend(0.6).then(() => {
            handle.cancel();
            return ctx.resume();
          });
          await Promise.resolve();
        },
        { piano: voice === 'piano' },
      );
      assertSmooth(cancelled, 0.6, `${voice} Abbrechen`);
      expect(peak(cancelled, 0.7, 2)).toBeLessThan(1e-3);
    });
  }

  for (const voice of ['sine', 'organ', 'pad'] as const) {
    it(`${voice}: Einsatz ohne Sprung`, async () => {
      const buffer = await renderOffline(1, (engine) => {
        engine.play(
          { duration: 0.6, events: [{ at: 0, dur: 0.6, pitch: 45, vel: 0.8, voice }] },
          { at: 0.1 },
        );
      });
      const sustained = maxSlope(buffer, 0.4, 0.6);
      expect(maxSlope(buffer, 0.095, 0.12)).toBeLessThanOrEqual(sustained * 1.5 + 1e-4);
    });
  }

  for (const voice of PITCHED_VOICES) {
    it(`${voice}: gehaltener Ton (Klaviatur) endet beim Loslassen ohne Sprung`, async () => {
      const buffer = await renderOffline(
        2,
        async (engine, ctx) => {
          const note = engine.noteOn(voice === 'bass' ? 40 : 57, voice);
          void ctx.suspend(0.6).then(() => {
            note.release();
            note.release(); // doppelt loslassen schadet nicht
            return ctx.resume();
          });
          await Promise.resolve();
        },
        { piano: voice === 'piano' },
      );
      expect(peak(buffer, 0.3, 0.6)).toBeGreaterThan(0.01);
      assertSmooth(buffer, 0.6, `${voice} Loslassen`);
      expect(peak(buffer, 1.25, 2)).toBeLessThan(1e-3);
    });
  }

  it('„Alles stoppen“ beendet Pläne, gehaltene Töne und Drones sanft', async () => {
    let listened = 0;
    const buffer = await renderOffline(
      2,
      async (engine, ctx) => {
        engine.onStopAll(() => {
          listened += 1;
        });
        engine.play(render(chordMusical([60, 64, 67], 8), { voice: 'piano', tempo: 60 }), {
          at: 0.05,
        });
        engine.noteOn(72, 'epiano');
        engine.startDrone([48, 55], 'organ');
        void ctx.suspend(0.8).then(() => {
          engine.stopAll();
          return ctx.resume();
        });
        await Promise.resolve();
      },
      { piano: true },
    );
    expect(listened).toBe(1);
    expect(peak(buffer, 0.5, 0.8)).toBeGreaterThan(0.05);
    assertSmooth(buffer, 0.8, 'Alles stoppen');
    expect(peak(buffer, 1.2, 2)).toBeLessThan(1e-3);
  });
});

describe('Lautheit', () => {
  it('alle Klangfarben liegen innerhalb von 3 dB', async () => {
    const levels: Record<string, number> = {};
    for (const voice of PITCHED_VOICES) {
      const pitch = voice === 'bass' ? 48 : 60;
      const plan = render(toneMusical(pitch, 1.2), { voice, velocity: 0.8, tempo: 60 });
      const buffer = await renderOffline(1.6, playPlan(plan, 0), { piano: voice === 'piano' });
      levels[voice] = await kWeightedLevel(buffer, 0, 0.8);
    }
    const values = Object.values(levels);
    const spread = Math.max(...values) - Math.min(...values);
    expect(spread, JSON.stringify(levels)).toBeLessThanOrEqual(3);
  });
});

describe('Sinus in der Tiefe (D-165)', () => {
  /** Ton rendern; Amplitude des 2., 3. und 4. Teiltons relativ zum Grundton. */
  async function partials(
    pitch: number,
  ): Promise<{ buffer: AudioBuffer; hz: number; ratios: number[] }> {
    const plan = render(toneMusical(pitch, 1.2), { voice: 'sine', velocity: 0.8, tempo: 60 });
    const buffer = await renderOffline(1.6, playPlan(plan, 0));
    const hz = 440 * Math.pow(2, (pitch - 69) / 12);
    const base = powerAt(buffer, 0.2, 0.8, hz);
    const ratios = SINE_PARTIALS.map(([multiple]) =>
      Math.sqrt(powerAt(buffer, 0.2, 0.8, hz * multiple) / base),
    );
    return { buffer, hz, ratios };
  }

  it('bleibt ab F3 rein', async () => {
    for (const pitch of [53, 69, 84]) {
      const { ratios } = await partials(pitch);
      for (const ratio of ratios) expect(ratio, `Tonhöhe ${String(pitch)}`).toBeLessThan(1e-3);
    }
  });

  it('bekommt darunter leise Obertöne, die mit der Tiefe zunehmen', async () => {
    const f2 = await partials(41); // eine Oktave unter F3: halbe Stärke
    const f1 = await partials(29); // zwei Oktaven darunter: volle Stärke
    SINE_PARTIALS.forEach(([, level], i) => {
      expect(Math.abs((f2.ratios[i] ?? 0) - level / 2)).toBeLessThan(0.02);
      expect(Math.abs((f1.ratios[i] ?? 0) - level)).toBeLessThan(0.02);
    });
  });

  it('Tonhöhe und Einsatz bleiben sauber', async () => {
    const { buffer, hz } = await partials(36);
    expect(Math.abs(1200 * Math.log2(fundamentalNear(buffer, 0.2, hz, 0.8) / hz))).toBeLessThan(2);
    const sustained = maxSlope(buffer, 0.4, 0.6);
    expect(maxSlope(buffer, 0, 0.03)).toBeLessThanOrEqual(sustained * 1.5 + 1e-4);
  });
});

describe('Akkorde mit vollem Anschlag (D-166)', () => {
  /** Pegel über 6 kHz (steiler Hochpass) relativ zum Gesamtpegel, in dB: je höher, desto offener. */
  async function brightness(buffer: AudioBuffer, from: number, to: number): Promise<number> {
    const ctx = new OfflineAudioContext(1, buffer.length, buffer.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    let node: AudioNode = src;
    for (let i = 0; i < 4; i++) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6000;
      node.connect(hp);
      node = hp;
    }
    node.connect(ctx.destination);
    src.start(0);
    const high = await ctx.startRendering();
    const level = (b: AudioBuffer) => toDb(rms(b.getChannelData(0), from, to, b.sampleRate));
    return level(high) - level(buffer);
  }

  const chord = [60, 64, 67, 72];
  // Leiser Anschlag, damit der Akkord unter dem Begrenzer bleibt (−4 dBFS) und nichts verzerrt.
  const VEL = 0.35;

  it('ein Klavierakkord klingt so offen und so laut wie ein Einzelton', async () => {
    const renderPiano = (musical: Musical) =>
      renderOffline(1.6, playPlan(render(musical, { velocity: VEL, tempo: 60 }), 0), {
        piano: true,
      });
    const single = await renderPiano(toneMusical(64, 1.2));
    const full = await renderPiano(chordMusical(chord, 1.2));
    // Zum Vergleich wie bisher: leiser Anschlag (Anschlag/√n), kein eigener Pegel.
    const softPlan: PlaybackPlan = {
      duration: 1.2,
      events: chord.map((pitch) => ({ at: 0, dur: 1.14, pitch, vel: VEL / 2, voice: 'piano' })),
    };
    const soft = await renderOffline(1.6, playPlan(softPlan, 0), { piano: true });
    expect(peak(full)).toBeLessThan(0.55);

    const lSingle = await kWeightedLevel(single, 0, 0.8);
    const lFull = await kWeightedLevel(full, 0, 0.8);
    expect(
      Math.abs(lFull - lSingle),
      `Akkord ${lFull.toFixed(1)}, Ton ${lSingle.toFixed(1)}`,
    ).toBeLessThan(1.5);

    const bSingle = await brightness(single, 0, 0.8);
    const bFull = await brightness(full, 0, 0.8);
    const bSoft = await brightness(soft, 0, 0.8);
    expect(bFull - bSoft, 'offener als mit leisem Anschlag').toBeGreaterThan(6);
    expect(Math.abs(bFull - bSingle), 'so offen wie ein Einzelton').toBeLessThan(4);
  });

  it('gleich laut, egal wie viele Töne erklingen', async () => {
    const chords = [
      [60, 64],
      [60, 64, 67],
      [60, 64, 67, 70],
      [60, 62, 64, 65, 67, 69],
    ];
    for (const voice of ['organ', 'piano'] as const) {
      const levels: number[] = [];
      for (const pitches of chords) {
        const plan = render(chordMusical(pitches, 1.2), { voice, velocity: 0.8, tempo: 60 });
        const buffer = await renderOffline(1.6, playPlan(plan, 0), { piano: voice === 'piano' });
        levels.push(await kWeightedLevel(buffer, 0, 0.8));
      }
      const spread = Math.max(...levels) - Math.min(...levels);
      expect(spread, `${voice}: ${levels.map((l) => l.toFixed(1)).join(', ')}`).toBeLessThan(
        voice === 'organ' ? 1 : 1.5,
      );
    }
  });

  it('ein liegender Zweiklang ist so laut wie ein liegender Ton', async () => {
    const level = async (pitches: number[]) => {
      const buffer = await renderOffline(2, (engine) => {
        engine.startDrone(pitches, 'organ');
      });
      expect(hasNaN(buffer)).toBe(false);
      return kWeightedLevel(buffer, 0.6, 1.8);
    };
    const one = await level([48]);
    const two = await level([48, 55]);
    expect(Math.abs(two - one), `${one.toFixed(1)} / ${two.toFixed(1)}`).toBeLessThan(1);
  });
});

describe('Stimmung', () => {
  const cases: [PitchedVoice, number, number, number][] = [
    ['sine', 69, 440, 440],
    ['sine', 69, 432, 432],
    ['sine', 69.5, 440, 440 * Math.pow(2, 0.5 / 12)],
    ['organ', 57, 440, 220],
    ['piano', 69, 440, 440],
    ['piano', 69, 415, 415],
    ['piano', 60.25, 440, 440 * Math.pow(2, (60.25 - 69) / 12)],
    ['piano', 64, 440, 440 * Math.pow(2, -5 / 12)],
    ['piano', 50, 440, 440 * Math.pow(2, (50 - 69 - (0.012 * 49) / 100) / 12)],
    ['epiano', 64, 440, 440 * Math.pow(2, -5 / 12)],
  ];
  for (const [voice, pitch, a4, expected] of cases) {
    it(`${voice} ${String(pitch)} bei a¹ = ${String(a4)} Hz → ${expected.toFixed(2)} Hz`, async () => {
      const plan = render(toneMusical(pitch, 1.5), { voice, tempo: 60 });
      const buffer = await renderOffline(1.5, playPlan(plan, 0), { a4, piano: voice === 'piano' });
      const hz = fundamentalNear(buffer, 0.2, expected, 0.8);
      // höchstens 2 Cent Abweichung
      expect(Math.abs(1200 * Math.log2(hz / expected))).toBeLessThan(2);
    });
  }
});

describe('Timing', () => {
  it('Metronom-Klicks liegen auf die Millisekunde genau', async () => {
    const bar = metronomeBar({ tempo: 120, beatsPerBar: 4, subdivision: 1, accent: true });
    const plan: PlaybackPlan = {
      duration: bar.duration,
      events: bar.ticks.map((t) => ({
        at: t.offset,
        dur: 0.02,
        pitch: 60,
        vel: t.vel,
        voice: t.voice,
      })),
    };
    const buffer = await renderOffline(2.5, playPlan(plan, 0.1));
    const found = onsets(buffer, 0.01);
    expect(found).toHaveLength(4);
    found.forEach((t, i) => {
      expect(Math.abs(t - (0.1 + LIMITER_DELAY + i * 0.5))).toBeLessThan(0.002);
    });
  });

  it('Klavier-Einsatz ohne MP3-Vorlauf', async () => {
    const buffer = await renderOffline(
      1,
      playPlan(render(toneMusical(60, 0.5), { tempo: 60 }), 0.2),
      { piano: true },
    );
    const first = (onsets(buffer, 0.005)[0] ?? 1) - LIMITER_DELAY;
    expect(first - 0.2).toBeLessThan(0.006);
    expect(first - 0.2).toBeGreaterThanOrEqual(-0.0005);
  });
});

describe('Kadenzen', () => {
  it('klingen in allen Tonarten sauber', async () => {
    const keys = [...keysUpTo(6, 'major'), ...keysUpTo(6, 'minor')];
    const rng = createRng(3);
    for (let i = 0; i < 6; i++) {
      const cadence = generateCadence(rng, rng.pick(keys));
      const plan = render(
        progressionMusical(
          cadence.chords.map((c) => ({ pitches: chordVoices(c).map(midiOf), beats: c.beats })),
        ),
        { tempo: 100, velocity: 0.9 },
      );
      const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(toDb(peak(buffer))).toBeGreaterThan(-30);
    }
  });
});

describe('Akkorde und Tonleitern (Phase 5)', () => {
  it('weite Akkorde und Rootless-Voicings bleiben sauber', async () => {
    const rng = createRng(5);
    const types = ['13', '7alt', 'maj9', 'dim7'] as const;
    for (const type of types) {
      const kinds = voicingKindsFor(type);
      const kind = kinds.includes('rootless') ? 'rootless' : 'close';
      const placed = placeVoicing(rng, [{ low: 40, high: 84 }], voicingShape(type, kind, 0));
      const plan = render(chordMusical(placed.pitches, 4), { tempo: 90, velocity: 0.95 });
      const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
    }
  });

  it('Orgelpunkt mit Tonleiter darüber bleibt unter der Grenze', async () => {
    const plan = render(
      scaleModeOverDrone.playback(scaleModeOverDrone.example('mode:dorisch')).main,
      {
        tempo: 100,
        voice: 'organ',
      },
    );
    const buffer = await renderOffline(plan.duration + 1, playPlan(plan));
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
    expect(toDb(peak(buffer))).toBeGreaterThan(-30);
  });
});

describe('Tonstufen (Phase 6)', () => {
  it('Kadenz, Ton und Auflösung bleiben sauber (Klavier, mit Samples)', async () => {
    const rng = createRng(21);
    const config = {
      items: ['degree:major:7', 'degree:minor:b6', 'degree:major:#4'],
      voices: ['piano' as const],
      register: 'wide' as const,
    };
    for (let i = 0; i < 3; i++) {
      const q = degreeSingle.generate(config, rng);
      const playback = degreeSingle.playback(q);
      for (const musical of [playback.main, playback.afterAnswer]) {
        if (!musical) throw new Error('Auflösung fehlt');
        const plan = render(musical, { tempo: playback.tempo, voice: 'piano' });
        const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
        expect(hasNaN(buffer)).toBe(false);
        expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
        expect(toDb(peak(buffer))).toBeGreaterThan(-30);
      }
    }
  });

  it('Tonfolge über dem Drone bleibt unter der Grenze', async () => {
    const q = degreeSequence.generate(
      {
        items: ['degseq:dorian:8'],
        voices: ['epiano'],
        register: 'normal',
        params: { frame: 'drone' },
      },
      createRng(4),
    );
    const plan = render(degreeSequence.playback(q).main, { tempo: 92, voice: 'epiano' });
    const buffer = await renderOffline(plan.duration + 1, playPlan(plan));
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
  });
});

describe('Harmonik (Phase 6b)', () => {
  it('Jazz-Vierklänge, Blues und Akkordstufe mit Auflösung bleiben sauber (Klavier, mit Samples)', async () => {
    const rng = createRng(8);
    const config = (items: string[]) => ({
      items,
      voices: ['piano' as const],
      register: 'normal' as const,
    });
    const musicals = [
      harmonyProgression.playback(harmonyProgression.generate(config(['prog:two-five-one']), rng)),
      harmonyProgression.playback(harmonyProgression.generate(config(['prog:blues']), rng)),
      harmonyChordDegree.playback(harmonyChordDegree.generate(config(['hdeg:major:ii']), rng)),
    ];
    for (const playback of musicals) {
      for (const musical of [playback.main, playback.afterAnswer]) {
        if (!musical) continue;
        const plan = render(musical, { tempo: playback.tempo, voice: 'piano' });
        const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
        expect(hasNaN(buffer)).toBe(false);
        expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
        expect(toDb(peak(buffer))).toBeGreaterThan(-30);
      }
    }
  });

  it('Basslinie mit hervorgehobenem Bass bleibt unter der Grenze', async () => {
    const q = harmonyBassline.generate(
      { items: ['hbass:inv:5'], voices: ['epiano'], register: 'normal' },
      createRng(2),
    );
    const playback = harmonyBassline.playback(q);
    const plan = render(playback.main, { tempo: playback.tempo, voice: 'epiano' });
    const buffer = await renderOffline(plan.duration + 1, playPlan(plan));
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
  });
});

describe('Harmonik (Phase 6c)', () => {
  it('Chromatik (Jazz und Moll) und Modulation bleiben sauber (Klavier, mit Samples)', async () => {
    const rng = createRng(12);
    const config = (items: string[]) => ({
      items,
      voices: ['piano' as const],
      register: 'normal' as const,
    });
    const musicals = [
      harmonyChromatic.playback(harmonyChromatic.generate(config(['hchrom:major:subV7']), rng)),
      harmonyChromatic.playback(harmonyChromatic.generate(config(['hchrom:minor:It6']), rng)),
      harmonyModulation.playback(harmonyModulation.generate(config(['hmod:major:parallel']), rng)),
    ];
    for (const playback of musicals) {
      const plan = render(playback.main, { tempo: playback.tempo, voice: 'piano' });
      const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(toDb(peak(buffer))).toBeGreaterThan(-30);
    }
  });

  it('Melodie nachspielen: Tonika-Dreiklang und Melodie bleiben sauber (Klavier, mit Samples)', async () => {
    const q = byEarMelody.generate(
      { items: ['bymel:penta:6'], voices: ['piano'], register: 'normal', params: { keys: 3 } },
      createRng(9),
    );
    const playback = byEarMelody.playback(q);
    const plan = render(melodyWithChord(q), { tempo: playback.tempo, voice: 'piano' });
    const buffer = await renderOffline(plan.duration + 1, playPlan(plan), { piano: true });
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
    expect(toDb(peak(buffer))).toBeGreaterThan(-30);
  });
});

describe('Rhythmus (Phase 7)', () => {
  it('Einzähler genau ein Takt, Pause bleibt still, Einsätze auf den Punkt', async () => {
    // 4/4 bei 120: Einzähler 0–2 s, dann Viertelpause, Viertel, zwei Achtel, Viertel.
    const rhythm = { meter: '4/4', bars: [['qr', 'q', '88', 'q']] };
    const plan = render(rhythmMusical(rhythm, { pulse: false }), { tempo: 120 });
    const buffer = await renderOffline(plan.duration + 0.5, playPlan(plan, 0.1));
    expect(hasNaN(buffer)).toBe(false);
    expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
    // Der Plan selbst: Einsätze auf die Millisekunde (Einzähler 0–1,5 s, Rhythmus ab 2 s).
    expect(plan.events.map((e) => e.at)).toEqual([0, 0.5, 1, 1.5, 2.5, 3, 3.25, 3.5]);
    // Im Klang: vier Klicks, dann Stille während der Viertelpause, dann der erste Ton.
    const found = onsets(buffer, 0.01).map((t) => t - 0.1 - LIMITER_DELAY);
    [0, 0.5, 1, 1.5, 2.5].forEach((expected, i) => {
      expect(Math.abs((found[i] ?? -1) - expected)).toBeLessThan(0.003);
    });
    const silent = peak(buffer, 0.1 + LIMITER_DELAY + 1.75, 0.1 + LIMITER_DELAY + 2.45);
    expect(silent).toBeLessThan(0.002);
  });

  it('Diktat mit Puls und Einzähler bleibt sauber (alle Taktarten der Prüfungsstufe)', async () => {
    for (const meter of ['4/4', '3/4', '6/8']) {
      const q = rhythmDictation.generate(
        {
          items: ['rdict:exam'],
          voices: ['piano'],
          register: 'normal',
          params: { meters: [meter], bars: 2 },
        },
        createRng(4),
      );
      const playback = rhythmDictation.playback(q);
      const plan = render(playback.main, { tempo: playback.tempo });
      const buffer = await renderOffline(plan.duration + 0.5, playPlan(plan));
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(toDb(peak(buffer))).toBeGreaterThan(-30);
    }
  });

  it('Timing-Begleitung (Klick, Groove, Achtel, Offbeat, Lücke) bleibt sauber, die Lücke still', async () => {
    const sec = 0.6;
    for (const kind of TIMING_KINDS) {
      const generated = rhythmTiming.generate(
        { items: [timingItem(kind)], voices: ['piano'], register: 'normal', params: {} },
        createRng(7),
      );
      const q = { ...generated, tempo: 100 };
      const plan = render(timingBacking(q), { tempo: q.tempo });
      const buffer = await renderOffline(plan.duration + 0.5, playPlan(plan, 0.1));
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(toDb(peak(buffer))).toBeGreaterThan(-30);
      if (kind === 'gap') {
        // Letzter Klick auf Schlag 11, Schlussklick auf Schlag 20: dazwischen nichts.
        const from = 0.1 + LIMITER_DELAY + 11 * sec + 0.3;
        const to = 0.1 + LIMITER_DELAY + 20 * sec - 0.05;
        expect(peak(buffer, from, to)).toBeLessThan(0.002);
        expect(peak(buffer, to, to + 0.2)).toBeGreaterThan(0.01);
      }
    }
  });

  it('Hör-Übungen klingen sauber: Taktart, Tempo, Unterteilung, Swing, Polyrhythmus', async () => {
    const config = (item: string, params?: Record<string, string>) => ({
      items: [item],
      voices: ['piano' as const],
      register: 'normal' as const,
      ...(params ? { params } : {}),
    });
    const cases: { musical: ReturnType<typeof meterMusical>; tempo: number }[] = [];
    for (const meter of ['3/4', '6/8', '7/8:322', '12/8']) {
      const q = rhythmMeter.generate(config(meterItem(meter)), createRng(11));
      cases.push({ musical: meterMusical(q), tempo: q.tempo });
    }
    const flat = rhythmMeter.generate(config(meterItem('5/4'), { accent: 'off' }), createRng(2));
    cases.push({ musical: meterMusical(flat), tempo: flat.tempo });
    const tempo = rhythmTempo.generate(config(tempoItem('veryFast')), createRng(3));
    cases.push({ musical: tempoGroove(tempo), tempo: tempo.tempo });
    const sub = rhythmSubdivision.generate(config(subdivisionItem(7)), createRng(4));
    cases.push({ musical: subdivisionMusical({ ...sub, tempo: 66 }), tempo: 66 });
    for (const feel of SWING_FEELS) {
      const q = rhythmSwing.generate(config(swingItem(feel)), createRng(5));
      cases.push({ musical: swingMusical(q), tempo: q.tempo });
    }
    const poly = rhythmPolyrhythm.generate(config(polyItem(7, 4), { input: 'tap' }), createRng(6));
    cases.push({ musical: polyMusical(poly), tempo: poly.tempo });
    cases.push({ musical: polyTapTask(poly).backing, tempo: poly.tempo });
    for (const { musical, tempo: bpm } of cases) {
      const plan = render(musical, { tempo: bpm });
      const buffer = await renderOffline(plan.duration + 0.5, playPlan(plan));
      expect(hasNaN(buffer)).toBe(false);
      expect(peak(buffer)).toBeLessThanOrEqual(CEILING + 1e-4);
      expect(toDb(peak(buffer))).toBeGreaterThan(-30);
    }
  });
});

describe('Bildschirm an, solange es klingt (D-184)', () => {
  it('meldet jeden Klangbeginn und weiß, ob noch etwas von selbst weiterklingt', async () => {
    const ctx = new AudioContext();
    const engine = new AudioEngine(ctx);
    let started = 0;
    const stop = onActivity(() => {
      started += 1;
    });
    try {
      expect(engine.isSounding()).toBe(false);
      const drone = engine.startDrone([48]);
      expect(engine.isSounding()).toBe(true);
      drone.stop();
      expect(engine.isSounding()).toBe(false);

      const metronome = engine.startMetronome({
        tempo: 90,
        beatsPerBar: 4,
        subdivision: 1,
        accent: true,
      });
      expect(engine.isSounding()).toBe(true);
      metronome.stop();
      expect(engine.isSounding()).toBe(false);

      const chord = engine.play(
        render(chordMusical([60, 64, 67], 0.5), { voice: 'sine', tempo: 240 }),
      );
      expect(engine.isSounding()).toBe(true);
      await chord.finished;
      expect(engine.isSounding()).toBe(false);

      // Eine gehaltene Taste kommt mit einer Berührung: Sie meldet sich, klingt aber nicht „von selbst“.
      const key = engine.noteOn(60, 'sine');
      expect(engine.isSounding()).toBe(false);
      key.release();
      expect(started).toBe(4);
    } finally {
      stop();
      engine.stopAll();
      await ctx.close();
    }
  });

  it('beim Rendern meldet sie nichts', async () => {
    let started = 0;
    const stop = onActivity(() => {
      started += 1;
    });
    await renderOffline(0.5, (engine) => {
      engine.startDrone([48]);
      engine.play(render(chordMusical([60, 64, 67], 0.5), { voice: 'sine', tempo: 240 }), {
        at: 0.05,
      });
    });
    stop();
    expect(started).toBe(0);
  });
});
