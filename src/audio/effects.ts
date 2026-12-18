import type { Musical } from './plan';

/**
 * Tontechnisches Hören (Phase 11): Effekte als reine Daten. Die Übungen beschreiben, was auf
 * Seite A und B liegt; die Engine baut daraus die Knoten (effects-graph.ts).
 */

export type EffectSpec =
  /** Glockenfilter: Band anheben (gainDb > 0) oder absenken. */
  | { type: 'eq'; freq: number; gainDb: number; q: number }
  | { type: 'gain'; db: number }
  /** −1 = ganz links, 0 = Mitte, 1 = ganz rechts. */
  | { type: 'pan'; pan: number }
  /** Hall: Anteil 0–1 und Nachhallzeit in Sekunden. */
  | { type: 'reverb'; mix: number; seconds: number }
  | {
      type: 'compress';
      threshold: number;
      ratio: number;
      knee: number;
      attack: number;
      release: number;
    }
  /** Sättigung: Verstärkung vor der Kennlinie (1 = kaum) und Anteil 0–1. */
  | { type: 'distort'; drive: number; mix: number };

export type AbSide = 'a' | 'b';

/** Quelle des Vergleichs: rosa Rauschen oder ein Begleit-Loop (Schlagzeug, Bass, Akkorde). */
export type AbSource = { kind: 'noise' } | { kind: 'loop'; music: Musical; tempo: number };

/** Ein A/B-Vergleich: dieselbe Quelle, zwei Bearbeitungen, nahtlos umschaltbar. */
export interface AbTask {
  source: AbSource;
  a: EffectSpec[];
  b: EffectSpec[];
  /** Beide Seiten auf gleiche Lautheit bringen (Kompression, Verzerrung): Lautstärke verrät nichts. */
  matchLoudness: boolean;
}

export interface AbStep {
  side: AbSide;
  seconds: number;
}

/** Vorspiel einer Frage: A, B, A, B. */
export const AB_DEMO: readonly AbStep[] = [
  { side: 'a', seconds: 2.5 },
  { side: 'b', seconds: 2.5 },
  { side: 'a', seconds: 2.5 },
  { side: 'b', seconds: 2.5 },
];

/** Überblendzeit beim Umschalten (Sekunden): kurz genug für direkten Vergleich, ohne Knacksen. */
export const AB_CROSSFADE = 0.01;
/** Freies Hören mit A/B-Schalter: höchstens so lange am Stück. */
export const AB_MAX_SECONDS = 30;

/** Oktavbänder (Mittenfrequenzen nach ISO 266) von 63 Hz bis 16 kHz. */
export const OCTAVE_BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

/** Terzbänder von 63 Hz bis 16 kHz. */
export const THIRD_BANDS = [
  63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150,
  4000, 5000, 6300, 8000, 10000, 12500, 16000,
] as const;

/** Güte eines Glockenfilters mit einer Bandbreite von `octaves` Oktaven. */
export function qForBandwidth(octaves: number): number {
  const two = Math.pow(2, octaves);
  return Math.sqrt(two) / (two - 1);
}

export const OCTAVE_Q = qForBandwidth(1);
export const THIRD_Q = qForBandwidth(1 / 3);

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number): number {
  return 20 * Math.log10(Math.max(gain, 1e-12));
}

/** Umschaltzeitpunkte eines Ablaufs ab `start`; dazu das Ende. */
export function abTimeline(
  steps: readonly AbStep[],
  start: number,
): { switches: { time: number; side: AbSide }[]; end: number } {
  let time = start;
  const switches = steps.map((step) => {
    const at = { time, side: step.side };
    time += step.seconds;
    return at;
  });
  return { switches, end: time };
}

/** Seite zu einem Zeitpunkt eines Ablaufs (vor dem Start: die erste). */
export function abSideAt(
  switches: readonly { time: number; side: AbSide }[],
  time: number,
): AbSide {
  let side: AbSide = switches[0]?.side ?? 'a';
  for (const s of switches) if (s.time <= time) side = s.side;
  return side;
}

/** Weiche Sättigungskennlinie (tanh), auf ±1 normiert. */
export function distortionCurve(drive: number, size = 2048): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(size);
  const k = Math.max(1, drive);
  const norm = Math.tanh(k);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

/** Deterministischer Zufall (gleiche Klänge in Tests und auf allen Geräten). */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Impulsantwort für den Hall: zwei unabhängige Rauschkanäle mit exponentiellem Abfall
 * (−60 dB nach `seconds`), kurzer Vorverzögerung und weicher Einblendung.
 */
export function impulseResponse(
  seconds: number,
  sampleRate: number,
  seed = 7,
): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const predelay = Math.round(0.012 * sampleRate);
  const length = predelay + Math.max(1, Math.round(seconds * sampleRate));
  const rand = lcg(seed);
  const fadeIn = Math.round(0.004 * sampleRate);
  const make = () => {
    const data = new Float32Array(length);
    for (let i = predelay; i < length; i++) {
      const t = (i - predelay) / sampleRate;
      const decay = Math.exp((-6.907755 * t) / seconds);
      const ramp = Math.min(1, (i - predelay) / Math.max(1, fadeIn));
      data[i] = (rand() * 2 - 1) * decay * ramp;
    }
    return data;
  };
  return [make(), make()];
}

/**
 * Rauschen, das sich nahtlos wiederholt: Das Ende ist in den Anfang überblendet
 * (gleiche Leistung), sodass beim Schleifen kein Sprung entsteht.
 */
export function loopable(samples: Float32Array, fade: number): Float32Array<ArrayBuffer> {
  const length = samples.length - fade;
  if (length <= fade) throw new Error('Zu kurz zum Überblenden');
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    if (i < fade) {
      const w = i / fade;
      out[i] = (samples[i] ?? 0) * Math.sqrt(w) + (samples[length + i] ?? 0) * Math.sqrt(1 - w);
    } else {
      out[i] = samples[i] ?? 0;
    }
  }
  return out;
}

/** Mittlere Leistung in dB (für den Lautheitsausgleich). */
export function meanSquareDb(channels: readonly Float32Array[]): number {
  let sum = 0;
  let count = 0;
  for (const data of channels) {
    for (const v of data) sum += v * v;
    count += data.length;
  }
  return 10 * Math.log10(Math.max(sum / Math.max(1, count), 1e-12));
}
