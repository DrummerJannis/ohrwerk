import {
  VoiceBuilder,
  pitchDecayFactor,
  velocityGain,
  type Instrument,
  type NoteRequest,
  type VoiceHandle,
} from './common';

/**
 * Ab dieser Frequenz (F3, MIDI 53) bleibt der Sinus rein. So bleibt auch die Hörschwelle rein:
 * Ihr tiefster Ton liegt vier Halbtöne unter dem tiefsten Grundton a.
 */
export const SINE_PURE_FROM_HZ = 440 * Math.pow(2, (53 - 69) / 12);

/**
 * Leise Obertöne für tiefe Sinustöne (Vielfaches der Frequenz, Pegel bei voller Stärke).
 * Kleine Lautsprecher (Handy, Laptop) geben den Grundton im Bass kaum wieder. Über die Obertöne
 * hört man die Tonhöhe trotzdem, so wie beim Klavier.
 */
export const SINE_PARTIALS: readonly (readonly [multiple: number, level: number])[] = [
  [2, 0.45],
  [3, 0.25],
  [4, 0.12],
];

/** Stärke der Obertöne: 0 ab F3, wächst mit der Tiefe auf 1 zwei Oktaven tiefer (F1). */
export function sineSupport(freq: number): number {
  if (!(freq > 0) || freq >= SINE_PURE_FROM_HZ) return 0;
  return Math.min(1, Math.log2(SINE_PURE_FROM_HZ / freq) / 2);
}

/** Sinuston mit weicher Hüllkurve, in der Tiefe mit leisen Obertönen (D-165). */
export function createSine(ctx: BaseAudioContext, trim: number): Instrument {
  return {
    play(req: NoteRequest, out: AudioNode): VoiceHandle {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const osc = v.source(ctx.createOscillator());
      osc.type = 'sine';
      osc.frequency.setValueAtTime(req.freq, req.time);
      osc.connect(v.env);
      const support = sineSupport(req.freq);
      if (support > 0) {
        for (const [multiple, level] of SINE_PARTIALS) {
          const partial = v.source(ctx.createOscillator());
          partial.type = 'sine';
          partial.frequency.setValueAtTime(req.freq * multiple, req.time);
          const gain = v.track(ctx.createGain());
          gain.gain.value = level * support;
          partial.connect(gain);
          gain.connect(v.env);
        }
      }
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.012,
        peak: velocityGain(req.vel) * trim,
        sustain: 1,
        decay: 1,
        release: 0.09,
      });
      return v.start(req.time, end);
    },
  };
}

/** E-Piano: 2-Operator-FM mit abklingendem Modulationsindex (glockiger Anschlag). */
export function createEPiano(ctx: BaseAudioContext, trim: number): Instrument {
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const carrier = v.source(ctx.createOscillator());
      const modulator = v.source(ctx.createOscillator());
      const tine = v.source(ctx.createOscillator());
      const modDepth = v.track(ctx.createGain());
      const tineDepth = v.track(ctx.createGain());
      carrier.type = 'sine';
      modulator.type = 'sine';
      tine.type = 'sine';
      carrier.frequency.setValueAtTime(req.freq, req.time);
      modulator.frequency.setValueAtTime(req.freq, req.time);
      tine.frequency.setValueAtTime(req.freq * 14, req.time);

      const brightness = 0.6 + 0.8 * req.vel;
      modDepth.gain.setValueAtTime(req.freq * 1.9 * brightness, req.time);
      modDepth.gain.setTargetAtTime(req.freq * 0.35, req.time, 0.28);
      tineDepth.gain.setValueAtTime(req.freq * 0.9 * brightness, req.time);
      tineDepth.gain.setTargetAtTime(0, req.time, 0.018);

      modulator.connect(modDepth);
      tine.connect(tineDepth);
      modDepth.connect(carrier.frequency);
      tineDepth.connect(carrier.frequency);
      carrier.connect(v.env);

      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.004,
        peak: velocityGain(req.vel) * trim,
        sustain: 0,
        decay: 1.5 * pitchDecayFactor(req.freq),
        release: 0.18,
      });
      return v.start(req.time, end);
    },
  };
}

/** Orgel: additive Synthese mit zugriegelähnlichen Teiltönen (ohne Sub-Oktave, damit die Oktavlage eindeutig bleibt). */
export function createOrgan(ctx: BaseAudioContext, trim: number): Instrument {
  const real = new Float32Array([0, 1, 0.55, 0.3, 0.35, 0, 0.12, 0, 0.15]);
  const imag = new Float32Array(real.length);
  const wave = ctx.createPeriodicWave(real, imag);
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const osc = v.source(ctx.createOscillator());
      osc.setPeriodicWave(wave);
      osc.frequency.setValueAtTime(req.freq, req.time);
      osc.connect(v.env);
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.01,
        peak: velocityGain(req.vel) * trim,
        sustain: 1,
        decay: 1,
        release: 0.06,
      });
      return v.start(req.time, end);
    },
  };
}

/** Pad: zwei leicht verstimmte Sägezähne durch einen Tiefpass, langsamer Einschwingvorgang. */
export function createPad(ctx: BaseAudioContext, trim: number): Instrument {
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const filter = v.track(ctx.createBiquadFilter());
      filter.type = 'lowpass';
      filter.Q.value = 0.5;
      filter.frequency.setValueAtTime(Math.min(4200, req.freq * 5 + 400), req.time);
      for (const cents of [-7, 7]) {
        const osc = v.source(ctx.createOscillator());
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(req.freq, req.time);
        osc.detune.setValueAtTime(cents, req.time);
        const g = v.track(ctx.createGain());
        g.gain.value = 0.5;
        osc.connect(g);
        g.connect(filter);
      }
      filter.connect(v.env);
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.14,
        peak: velocityGain(req.vel) * trim,
        sustain: 0.85,
        decay: 0.6,
        release: 0.5,
      });
      return v.start(req.time, end);
    },
  };
}

/** Bass: Sägezahn mit Filterhüllkurve. */
export function createBass(ctx: BaseAudioContext, trim: number): Instrument {
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const osc = v.source(ctx.createOscillator());
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(req.freq, req.time);
      const filter = v.track(ctx.createBiquadFilter());
      filter.type = 'lowpass';
      filter.Q.value = 1.2;
      const top = Math.min(6000, req.freq * (6 + 6 * req.vel));
      filter.frequency.setValueAtTime(top, req.time);
      filter.frequency.setTargetAtTime(Math.max(120, req.freq * 2.2), req.time + 0.005, 0.12);
      osc.connect(filter);
      filter.connect(v.env);
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.005,
        peak: velocityGain(req.vel) * trim,
        sustain: 0.7,
        decay: 0.35,
        release: 0.08,
      });
      return v.start(req.time, end);
    },
  };
}

/** Synth-Klavier als Rückfall, wenn die Samples nicht geladen werden können. */
export function createSynthPiano(ctx: BaseAudioContext, trim: number): Instrument {
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const filter = v.track(ctx.createBiquadFilter());
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(9000, req.freq * (4 + 8 * req.vel)), req.time);
      filter.frequency.setTargetAtTime(Math.min(4000, req.freq * 2.5), req.time, 0.4);
      const partials: [OscillatorType, number, number][] = [
        ['triangle', 1, 0.8],
        ['sine', 2, 0.25],
        ['sine', 3, 0.08],
      ];
      for (const [type, ratio, level] of partials) {
        const osc = v.source(ctx.createOscillator());
        osc.type = type;
        osc.frequency.setValueAtTime(req.freq * ratio, req.time);
        const g = v.track(ctx.createGain());
        g.gain.value = level;
        osc.connect(g);
        g.connect(filter);
      }
      filter.connect(v.env);
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.004,
        peak: velocityGain(req.vel) * trim,
        sustain: 0,
        decay: 1.3 * pitchDecayFactor(req.freq),
        release: 0.2,
      });
      return v.start(req.time, end);
    },
  };
}
