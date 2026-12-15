/**
 * Tonhöhenerkennung mit pitchy (McLeod Pitch Method). Läuft auf einem Messfenster
 * (2048 Samples); `trackSamples` wertet eine ganze Aufnahme aus (Tests, Aufnahmen).
 */

import { PitchDetector } from 'pitchy';
import { hzToMidi, type PitchFrame } from './analysis';

export const FRAME_SIZE = 2048;

export interface DetectorOptions {
  /** Mindest-Klarheit (0–1) der Erkennung. */
  clarity?: number;
  /** Erlaubter Bereich der Grundfrequenz in Hz (Gesang: ca. E₁ bis g³). */
  minHz?: number;
  maxHz?: number;
  /** Mindestpegel (RMS, 0–1): leiser ist Stille. */
  minRms?: number;
}

const DEFAULTS: Required<DetectorOptions> = {
  clarity: 0.86,
  minHz: 60,
  maxHz: 1400,
  minRms: 0.008,
};

export interface Detection {
  hz: number;
  clarity: number;
  rms: number;
}

export interface Detector {
  /** Ergebnis für ein Messfenster; null bei Stille oder ohne klaren Ton. */
  detect(frame: Float32Array, sampleRate: number): Detection | null;
  /** Pegel (RMS) des Fensters, auch bei Stille (für die Pegelanzeige). */
  level(frame: Float32Array): number;
}

function rmsOf(frame: Float32Array): number {
  let sum = 0;
  for (const v of frame) sum += v * v;
  return Math.sqrt(sum / Math.max(1, frame.length));
}

export function createDetector(size = FRAME_SIZE, options: DetectorOptions = {}): Detector {
  const o = { ...DEFAULTS, ...options };
  const detector = PitchDetector.forFloat32Array(size);
  detector.clarityThreshold = o.clarity;
  return {
    level: rmsOf,
    detect(frame, sampleRate) {
      const rms = rmsOf(frame);
      if (rms < o.minRms) return null;
      const [hz, clarity] = detector.findPitch(frame, sampleRate);
      if (!Number.isFinite(hz) || clarity < o.clarity || hz < o.minHz || hz > o.maxHz) return null;
      return { hz, clarity, rms };
    },
  };
}

/** Wertet eine Aufnahme in Schritten von `hop` Samples aus (Standard: ca. 60 pro Sekunde). */
export function trackSamples(
  samples: Float32Array,
  sampleRate: number,
  options: DetectorOptions & { hop?: number; a4?: number } = {},
): PitchFrame[] {
  const detector = createDetector(FRAME_SIZE, options);
  const hop = options.hop ?? Math.round(sampleRate / 60);
  const frames: PitchFrame[] = [];
  for (let at = 0; at + FRAME_SIZE <= samples.length; at += hop) {
    const window = samples.subarray(at, at + FRAME_SIZE);
    const found = detector.detect(window, sampleRate);
    frames.push({
      // Zeitpunkt = Mitte des Fensters.
      t: (at + FRAME_SIZE / 2) / sampleRate,
      midi: found ? hzToMidi(found.hz, options.a4) : null,
    });
  }
  return frames;
}
