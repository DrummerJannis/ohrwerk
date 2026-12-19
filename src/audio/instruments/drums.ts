import type { DrumVoice } from '../types';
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
 * Rückmelde-Klänge aus kurzen Rauschimpulsen mit breiten Filtern (Q ≤ 1,5), damit keine
 * Tonhöhe entsteht. Richtig: zwei helle, aufsteigende Tupfer. Falsch: ein weicher, dumpfer
 * Tupfer. Geschafft: vier Tupfer, die heller werden.
 */
const CUE_TAPS: Record<'cueRight' | 'cueWrong' | 'cueDone', readonly CueTap[]> = {
  cueRight: [
    { at: 0, filter: 'bandpass', freq: 2600, q: 1.4, level: 0.8, decay: 0.018 },
    { at: 0.07, filter: 'bandpass', freq: 4800, q: 1.4, level: 1, decay: 0.028 },
  ],
  cueWrong: [{ at: 0, filter: 'lowpass', freq: 650, q: 0.7, level: 1, decay: 0.045 }],
  cueDone: [
    { at: 0, filter: 'bandpass', freq: 2400, q: 1.2, level: 0.6, decay: 0.02 },
    { at: 0.065, filter: 'bandpass', freq: 3400, q: 1.2, level: 0.7, decay: 0.024 },
    { at: 0.13, filter: 'bandpass', freq: 4800, q: 1.2, level: 0.85, decay: 0.03 },
    { at: 0.21, filter: 'bandpass', freq: 6600, q: 1.2, level: 1, decay: 0.045 },
  ],
};

/**
 * Synthetische Schlagzeug- und Metronomklänge. Kurze Anstiege sind hier gewollt (Klick-Charakter),
 * Ausklänge laufen trotzdem über Rampen.
 */
export function createDrum(ctx: BaseAudioContext, voice: DrumVoice, trim: number): Instrument {
  return {
    play(req: NoteRequest, out: AudioNode): VoiceHandle {
      const v = new VoiceBuilder(ctx, out);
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
          const last = taps[taps.length - 1];
          const hold = last ? last.at + last.decay * 6 : 0.1;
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
