import { VoiceBuilder, type Instrument } from './common';

export type NoiseColor = 'white' | 'pink';

const cache = new WeakMap<BaseAudioContext, Map<NoiseColor, AudioBuffer>>();

/** Deterministischer Zufall, damit Offline-Tests reproduzierbar sind. */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Rauschen (weiß oder rosa) als Abtastwerte, auf Spitze 1 normiert. Deterministisch. */
export function noiseData(color: NoiseColor, length: number, seed = color === 'white' ? 1 : 2) {
  const data = new Float32Array(length);
  const rand = lcg(seed);
  if (color === 'white') {
    for (let i = 0; i < length; i++) data[i] = rand() * 2 - 1;
  } else {
    // Paul Kellets Filter für rosa Rauschen.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = rand() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i] ?? 0));
  if (peak > 0) for (let i = 0; i < length; i++) data[i] = (data[i] ?? 0) / peak;
  return data;
}

/** 2 Sekunden Rauschen (weiß oder rosa), pro Kontext einmal erzeugt. */
export function noiseBuffer(ctx: BaseAudioContext, color: NoiseColor): AudioBuffer {
  let byColor = cache.get(ctx);
  if (!byColor) {
    byColor = new Map();
    cache.set(ctx, byColor);
  }
  const cached = byColor.get(color);
  if (cached) return cached;

  const length = Math.floor(ctx.sampleRate * 2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  buffer.copyToChannel(noiseData(color, length), 0);
  byColor.set(color, buffer);
  return buffer;
}

/** Rauschen als Stimme (Schleife), mit weicher Hüllkurve. */
export function createNoise(ctx: BaseAudioContext, color: NoiseColor, trim: number): Instrument {
  return {
    play(req, out) {
      const v = new VoiceBuilder(ctx, out, req.gain);
      const src = v.bufferSource(ctx.createBufferSource(), 0);
      src.buffer = noiseBuffer(ctx, color);
      src.loop = true;
      src.connect(v.env);
      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.04,
        peak: Math.min(1, Math.max(0, req.vel)) * trim,
        sustain: 1,
        decay: 1,
        release: 0.12,
      });
      return v.start(req.time, end);
    },
  };
}
