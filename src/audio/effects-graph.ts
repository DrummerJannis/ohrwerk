import { dbToGain, distortionCurve, impulseResponse, type EffectSpec } from './effects';

/**
 * Baut aus Effekt-Beschreibungen Web-Audio-Knoten (Reihenschaltung). Gibt den Ausgang und alle
 * erzeugten Knoten zurück, damit sie nach dem Abspielen getrennt werden können.
 */
export function connectEffects(
  ctx: BaseAudioContext,
  specs: readonly EffectSpec[],
  input: AudioNode,
): { output: AudioNode; nodes: AudioNode[] } {
  const nodes: AudioNode[] = [];
  let current = input;
  const add = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };

  for (const spec of specs) {
    switch (spec.type) {
      case 'eq': {
        const filter = add(ctx.createBiquadFilter());
        filter.type = 'peaking';
        filter.frequency.value = spec.freq;
        filter.Q.value = spec.q;
        filter.gain.value = spec.gainDb;
        current.connect(filter);
        current = filter;
        break;
      }
      case 'gain': {
        const gain = add(ctx.createGain());
        gain.gain.value = dbToGain(spec.db);
        current.connect(gain);
        current = gain;
        break;
      }
      case 'pan': {
        const panner = add(ctx.createStereoPanner());
        panner.pan.value = Math.max(-1, Math.min(1, spec.pan));
        current.connect(panner);
        current = panner;
        break;
      }
      case 'reverb': {
        const sum = add(ctx.createGain());
        const dry = add(ctx.createGain());
        const wet = add(ctx.createGain());
        const convolver = add(ctx.createConvolver());
        convolver.buffer = reverbBuffer(ctx, spec.seconds);
        dry.gain.value = 1 - spec.mix * 0.5;
        wet.gain.value = spec.mix;
        current.connect(dry);
        current.connect(convolver);
        convolver.connect(wet);
        dry.connect(sum);
        wet.connect(sum);
        current = sum;
        break;
      }
      case 'compress': {
        const comp = add(ctx.createDynamicsCompressor());
        comp.threshold.value = spec.threshold;
        comp.ratio.value = spec.ratio;
        comp.knee.value = spec.knee;
        comp.attack.value = spec.attack;
        comp.release.value = spec.release;
        current.connect(comp);
        current = comp;
        break;
      }
      case 'distort': {
        const sum = add(ctx.createGain());
        const dry = add(ctx.createGain());
        const pre = add(ctx.createGain());
        const shaper = add(ctx.createWaveShaper());
        const wet = add(ctx.createGain());
        pre.gain.value = spec.drive;
        shaper.curve = distortionCurve(spec.drive);
        shaper.oversample = '4x';
        // Nach der Kennlinie ungefähr auf den Eingangspegel zurück.
        wet.gain.value = spec.mix / Math.max(1, spec.drive * 0.6);
        dry.gain.value = 1 - spec.mix;
        current.connect(dry);
        current.connect(pre);
        pre.connect(shaper);
        shaper.connect(wet);
        dry.connect(sum);
        wet.connect(sum);
        current = sum;
        break;
      }
    }
  }
  return { output: current, nodes };
}

const reverbCache = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>();

/** Impulsantwort als Puffer, pro Kontext und Länge einmal erzeugt. */
export function reverbBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  let bySeconds = reverbCache.get(ctx);
  if (!bySeconds) {
    bySeconds = new Map();
    reverbCache.set(ctx, bySeconds);
  }
  const cached = bySeconds.get(seconds);
  if (cached) return cached;
  const [left, right] = impulseResponse(seconds, ctx.sampleRate);
  const buffer = ctx.createBuffer(2, left.length, ctx.sampleRate);
  buffer.copyToChannel(left, 0);
  buffer.copyToChannel(right, 1);
  bySeconds.set(seconds, buffer);
  return buffer;
}

/** K-Bewertung (vereinfacht nach ITU-R BS.1770): Höhenanhebung und Hochpass für die Lautheit. */
export function kWeighting(ctx: BaseAudioContext, input: AudioNode): AudioNode {
  const shelf = ctx.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = 1500;
  shelf.gain.value = 4;
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 38;
  highpass.Q.value = 0.5;
  input.connect(shelf);
  shelf.connect(highpass);
  return highpass;
}
