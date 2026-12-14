import type { DrumVoice } from '../types';
import { VoiceBuilder, type Instrument, type NoteRequest, type VoiceHandle } from './common';
import { noiseBuffer } from './noise';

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
