import {
  diatonicChord,
  pitchClassOf,
  type KeyRef,
  type Mode,
  type NoteName,
  type PitchClass,
} from '@/theory';
import type { Rng } from './rng';
import { voiceChords, type VoicedChord } from './voice-leading';

export { closeVoicings, hasParallels, placements, type VoicedChord } from './voice-leading';

export type CadenceId =
  | 'I-IV-V-I'
  | 'I-ii6-V7-I'
  | 'I-IV-I64-V-I'
  | 'I-vi-IV-V-I'
  | 'i-iv-V-i'
  | 'i-ii°6-V7-i'
  | 'i-VI-iv-V-i';

interface CadenceStep {
  degree: number;
  seventh?: boolean;
  inversion?: number;
}

export interface CadencePattern {
  id: CadenceId;
  mode: Mode;
  /** Anzeige, z. B. „I – IV – V – I“. */
  label: string;
  steps: readonly CadenceStep[];
}

export const CADENCES: readonly CadencePattern[] = [
  {
    id: 'I-IV-V-I',
    mode: 'major',
    label: 'I – IV – V – I',
    steps: [{ degree: 1 }, { degree: 4 }, { degree: 5 }, { degree: 1 }],
  },
  {
    id: 'I-ii6-V7-I',
    mode: 'major',
    label: 'I – ii⁶ – V⁷ – I',
    steps: [
      { degree: 1 },
      { degree: 2, inversion: 1 },
      { degree: 5, seventh: true },
      { degree: 1 },
    ],
  },
  {
    id: 'I-IV-I64-V-I',
    mode: 'major',
    label: 'I – IV – I⁶₄ – V – I',
    steps: [
      { degree: 1 },
      { degree: 4 },
      { degree: 1, inversion: 2 },
      { degree: 5 },
      { degree: 1 },
    ],
  },
  {
    id: 'I-vi-IV-V-I',
    mode: 'major',
    label: 'I – vi – IV – V – I',
    steps: [{ degree: 1 }, { degree: 6 }, { degree: 4 }, { degree: 5 }, { degree: 1 }],
  },
  {
    id: 'i-iv-V-i',
    mode: 'minor',
    label: 'i – iv – V – i',
    steps: [{ degree: 1 }, { degree: 4 }, { degree: 5 }, { degree: 1 }],
  },
  {
    id: 'i-ii°6-V7-i',
    mode: 'minor',
    label: 'i – ii°⁶ – V⁷ – i',
    steps: [
      { degree: 1 },
      { degree: 2, inversion: 1 },
      { degree: 5, seventh: true },
      { degree: 1 },
    ],
  },
  {
    id: 'i-VI-iv-V-i',
    mode: 'minor',
    label: 'i – VI – iv – V – i',
    steps: [{ degree: 1 }, { degree: 6 }, { degree: 4 }, { degree: 5 }, { degree: 1 }],
  },
];

export function cadencesFor(mode: Mode): CadencePattern[] {
  return CADENCES.filter((c) => c.mode === mode);
}

export function cadencePattern(id: CadenceId): CadencePattern {
  const found = CADENCES.find((c) => c.id === id);
  if (!found) throw new Error(`Unbekannte Kadenz: ${id}`);
  return found;
}

export interface Cadence {
  key: KeyRef;
  pattern: CadencePattern;
  chords: VoicedChord[];
}

export interface CadenceOptions {
  pattern?: CadenceId;
  /** MIDI-Mitte der Oberstimmen (Standard 67 = g¹). Der Bass liegt etwa anderthalb Oktaven tiefer. */
  center?: number;
}

/** Kadenz in der Tonart mit zufälliger Lage und glatter Stimmführung (keine Quint-/Oktavparallelen). */
export function generateCadence(rng: Rng, key: KeyRef, options: CadenceOptions = {}): Cadence {
  const pattern = options.pattern
    ? cadencePattern(options.pattern)
    : rng.pick(cadencesFor(key.mode));
  if (pattern.mode !== key.mode) throw new Error(`Kadenz ${pattern.id} passt nicht zu ${key.mode}`);
  const chords = pattern.steps.map((step) => {
    const { root, type } = diatonicChord(key, step.degree, step.seventh ?? false);
    return { root, type, inversion: step.inversion ?? 0 };
  });
  const voiced = voiceChords(rng, chords, {
    center: options.center ?? 67,
    style: 'classic',
    label: `${pattern.id} in ${key.tonic}`,
  });
  return { key, pattern, chords: voiced };
}

/** Alle Töne eines gesetzten Akkords, Bass zuerst. */
export function chordVoices(chord: VoicedChord): NoteName[] {
  return [chord.bass, ...chord.upper];
}

/** Tonklasse der Oberstimme (für „Terz-/Quint-/Oktavlage“). */
export function sopranoPitchClass(chord: VoicedChord): PitchClass {
  const top = chord.upper[chord.upper.length - 1];
  if (top === undefined) throw new Error('Akkord ohne Oberstimme');
  return pitchClassOf(top);
}
