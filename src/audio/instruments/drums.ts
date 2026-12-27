import type { CueVoice, DrumVoice } from '../types';
import { VoiceBuilder, type Instrument, type NoteRequest, type VoiceHandle } from './common';
import { noiseBuffer } from './noise';

interface CueTap {
  /** Einsatz relativ zum Start (s). */
  at: number;
  filter: BiquadFilterType;
  freq: number;
  q: number;
  level: number;
  /** Zeitkonstante des Abklingens (s). */
  decay: number;
}

/**
 * Rückmelde-Klänge als kleine Schlagzeugfiguren aus gefiltertem Rauschen. Breite Filter (Q ≤ 1,4)
 * halten sie ohne Tonhöhe; den Charakter tragen Rhythmus, Helligkeit und Gewicht:
 *
 * - Richtig: Auftakt und heller Schlag mit Körper und Luft („ta-DAH“).
 * - Falsch: zwei weiche, dumpfe Schläge, der zweite dunkler („dum-dum“). Freundlich, nicht schrill.
 * - Serie (5, 10, 20 … in Folge): drei Schläge, die heller werden, mit längerem Glanz.
 * - Geschafft: ein kurzer Wirbel, der schneller und heller wird, bis in einen Beckenschlag.
 *
 * Jeder Schlag besteht aus Lagen, die zur selben Zeit einsetzen können: der hellen Spitze
 * (Bandpass), dem Körper (Tiefpass) und der Luft (Hochpass, längerer Ausklang).
 */
const CUE_TAPS: Record<CueVoice, readonly CueTap[]> = {
  cueRight: [
    { at: 0, filter: 'bandpass', freq: 2300, q: 1.1, level: 0.5, decay: 0.014 },
    { at: 0.075, filter: 'bandpass', freq: 4300, q: 1.1, level: 1, decay: 0.026 },
    { at: 0.075, filter: 'lowpass', freq: 520, q: 0.6, level: 0.5, decay: 0.03 },
    { at: 0.08, filter: 'highpass', freq: 7200, q: 0.5, level: 0.32, decay: 0.06 },
  ],
  cueWrong: [
    { at: 0, filter: 'lowpass', freq: 1300, q: 0.6, level: 0.7, decay: 0.034 },
    { at: 0.12, filter: 'lowpass', freq: 760, q: 0.6, level: 1, decay: 0.048 },
  ],
  cueStreak: [
    { at: 0, filter: 'bandpass', freq: 2300, q: 1.1, level: 0.45, decay: 0.013 },
    { at: 0.062, filter: 'bandpass', freq: 3300, q: 1.1, level: 0.6, decay: 0.016 },
    { at: 0.124, filter: 'bandpass', freq: 5000, q: 1.1, level: 1, decay: 0.028 },
    { at: 0.124, filter: 'lowpass', freq: 540, q: 0.6, level: 0.5, decay: 0.03 },
    { at: 0.13, filter: 'highpass', freq: 7600, q: 0.5, level: 0.42, decay: 0.058 },
  ],
  cueDone: [
    { at: 0, filter: 'bandpass', freq: 1900, q: 1.1, level: 0.42, decay: 0.014 },
    { at: 0.08, filter: 'bandpass', freq: 2500, q: 1.1, level: 0.5, decay: 0.015 },
    { at: 0.145, filter: 'bandpass', freq: 3300, q: 1.1, level: 0.6, decay: 0.016 },
    { at: 0.195, filter: 'bandpass', freq: 4200, q: 1.1, level: 0.72, decay: 0.017 },
    { at: 0.235, filter: 'bandpass', freq: 5400, q: 1.1, level: 0.85, decay: 0.018 },
    { at: 0.27, filter: 'lowpass', freq: 600, q: 0.6, level: 0.55, decay: 0.03 },
    { at: 0.27, filter: 'highpass', freq: 5200, q: 0.5, level: 1, decay: 0.04 },
  ],
};

/** Wie lange ein Rückmelde-Klang ansteht: bis die längste Lage abgeklungen ist (6 Zeitkonstanten). */
export function cueHold(voice: CueVoice): number {
  return Math.max(...CUE_TAPS[voice].map((tap) => tap.at + tap.decay * 6));
}

/**
 * Synthetische Schlagzeug- und Metronomklänge. Kurze Anstiege sind hier gewollt (Klick-Charakter),
 * Ausklänge laufen trotzdem über Rampen.
 */
export function createDrum(ctx: BaseAudioContext, voice: DrumVoice, trim: number): Instrument {
  return {
    play(req: NoteRequest, out: AudioNode): VoiceHandle {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const peak = Math.min(1, Math.max(0, req.vel)) * trim;
      const t = req.time;

      switch (voice) {
        case 'kick': {
          const osc = v.source(ctx.createOscillator());
          osc.type = 'sine';
          osc.frequency.setValueAtTime(150, t);
          osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
          osc.connect(v.env);
          return v.start(
            t,
            v.envelope(t, 0.01, { attack: 0.002, peak, sustain: 0, decay: 0.13, release: 0.25 }),
          );
        }
        case 'snare': {
          const noise = v.bufferSource(ctx.createBufferSource(), 0);
          noise.buffer = noiseBuffer(ctx, 'white');
          const hp = v.track(ctx.createBiquadFilter());
          hp.type = 'highpass';
          hp.frequency.value = 1400;
          const body = v.source(ctx.createOscillator());
          body.type = 'triangle';
          body.frequency.setValueAtTime(190, t);
          const bodyGain = v.track(ctx.createGain());
          bodyGain.gain.setValueAtTime(0.7, t);
          bodyGain.gain.setTargetAtTime(0, t, 0.04);
          noise.connect(hp);
          hp.connect(v.env);
          body.connect(bodyGain);
          bodyGain.connect(v.env);
          return v.start(
            t,
            v.envelope(t, 0.01, {
              attack: 0.001,
              peak: peak * 0.8,
              sustain: 0,
              decay: 0.07,
              release: 0.12,
            }),
          );
        }
        case 'hihat': {
          const noise = v.bufferSource(ctx.createBufferSource(), 0);
          noise.buffer = noiseBuffer(ctx, 'white');
          const hp = v.track(ctx.createBiquadFilter());
          hp.type = 'highpass';
          hp.frequency.value = 7000;
          noise.connect(hp);
          hp.connect(v.env);
          return v.start(
            t,
            v.envelope(t, 0.005, {
              attack: 0.001,
              peak: peak * 0.7,
              sustain: 0,
              decay: 0.025,
              release: 0.05,
            }),
          );
        }
        case 'woodblock': {
          const osc = v.source(ctx.createOscillator());
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1050, t);
          const bp = v.track(ctx.createBiquadFilter());
          bp.type = 'bandpass';
          bp.frequency.value = 1050;
          bp.Q.value = 3;
          const noise = v.bufferSource(ctx.createBufferSource(), 0);
          noise.buffer = noiseBuffer(ctx, 'white');
          const ng = v.track(ctx.createGain());
          ng.gain.setValueAtTime(0.5, t);
          ng.gain.setTargetAtTime(0, t, 0.004);
          osc.connect(v.env);
          noise.connect(ng);
          ng.connect(bp);
          bp.connect(v.env);
          return v.start(
            t,
            v.envelope(t, 0.005, {
              attack: 0.001,
              peak: peak * 0.8,
              sustain: 0,
              decay: 0.03,
              release: 0.05,
            }),
          );
        }
        case 'cueRight':
        case 'cueWrong':
        case 'cueStreak':
        case 'cueDone': {
          const noise = v.bufferSource(ctx.createBufferSource(), 0);
          noise.buffer = noiseBuffer(ctx, 'white');
          const taps = CUE_TAPS[voice];
          for (const tap of taps) {
            const gain = v.track(ctx.createGain());
            gain.gain.setValueAtTime(0, t + tap.at);
            gain.gain.linearRampToValueAtTime(tap.level, t + tap.at + 0.002);
            gain.gain.setTargetAtTime(0, t + tap.at + 0.002, tap.decay);
            const filter = v.track(ctx.createBiquadFilter());
            filter.type = tap.filter;
            filter.frequency.value = tap.freq;
            filter.Q.value = tap.q;
            noise.connect(gain);
            gain.connect(filter);
            filter.connect(v.env);
          }
          const hold = cueHold(voice);
          return v.start(
            t,
            v.envelope(t, hold, { attack: 0.001, peak, sustain: 1, decay: 1, release: 0.04 }),
          );
        }
        case 'click':
        case 'clickAccent':
        case 'clickSub': {
          const freq = voice === 'clickAccent' ? 2000 : voice === 'clickSub' ? 1100 : 1500;
          const level = voice === 'clickAccent' ? 1 : voice === 'clickSub' ? 0.5 : 0.75;
          const osc = v.source(ctx.createOscillator());
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          osc.connect(v.env);
          return v.start(
            t,
            v.envelope(t, 0.004, {
              attack: 0.001,
              peak: peak * level,
              sustain: 0,
              decay: 0.012,
              release: 0.03,
            }),
          );
        }
      }
    },
  };
}
