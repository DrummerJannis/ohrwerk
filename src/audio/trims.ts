import type { VoiceId } from './types';

/**
 * Pegelausgleich je Klangfarbe, damit alle gleich laut wirken.
 * Gemessen per Offline-Rendering (RMS eines c¹ bei Anschlag 0,8, siehe `engine.browser.test.ts`).
 */
export const VOICE_TRIMS: Record<VoiceId, number> = {
  piano: 2.97,
  sine: 0.265,
  epiano: 0.38,
  organ: 0.52,
  pad: 0.61,
  bass: 0.45,
  kick: 0.9,
  snare: 0.7,
  hihat: 0.5,
  click: 0.45,
  clickAccent: 0.5,
  clickSub: 0.4,
  woodblock: 0.5,
  cueRight: 0.55,
  cueWrong: 1.15,
  cueStreak: 0.44,
  cueDone: 0.2,
  noisePink: 0.25,
  noiseWhite: 0.15,
};
