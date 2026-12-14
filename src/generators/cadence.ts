import {
  chordPitchClasses,
  diatonicChord,
  midiOf,
  parsePitchClass,
  pitchClassOf,
  type ChordTypeId,
  type KeyRef,
  type Mode,
  type NoteName,
  type PitchClass,
} from '@/theory';
import type { Rng } from './rng';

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

export interface VoicedChord {
  root: PitchClass;
  type: ChordTypeId;
  inversion: number;
  bass: NoteName;
  /** Oberstimmen aufsteigend (enge Lage). */
  upper: NoteName[];
  /** Dauer in Schlägen. */
  beats: number;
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

/** Alle Lagen einer Tonklasse zwischen low und high. */
function placements(pc: PitchClass, low: number, high: number): NoteName[] {
  const clean = parsePitchClass(pc).pc;
  const result: NoteName[] = [];
  for (let oct = Math.floor(low / 12) - 2; oct <= Math.floor(high / 12) + 1; oct++) {
    const note = `${clean}${String(oct)}`;
    const m = midiOf(note);
    if (m >= low && m <= high) result.push(note);
  }
  return result;
}

/** Enge Lagen (Spannweite < Oktave) der Tonklassen, Oberstimme innerhalb [topLow, topHigh]. */
function closeVoicings(pcs: readonly PitchClass[], topLow: number, topHigh: number): NoteName[][] {
  const voicings: NoteName[][] = [];
  for (const top of pcs) {
    for (const topNote of placements(top, topLow, topHigh)) {
      const topMidi = midiOf(topNote);
      const others = pcs.filter((p) => p !== top);
      const below = others.map((pc) => {
        const options = placements(pc, topMidi - 11, topMidi - 1);
        return options[options.length - 1];
      });
      if (below.some((n) => n === undefined)) continue;
      const notes = [...(below as NoteName[]), topNote].sort((a, b) => midiOf(a) - midiOf(b));
      voicings.push(notes);
    }
  }
  return voicings;
}

function hasParallels(prev: readonly number[], next: readonly number[]): boolean {
  for (let i = 0; i < prev.length; i++) {
    for (let j = i + 1; j < prev.length; j++) {
      const a0 = prev[i] ?? 0;
      const b0 = prev[j] ?? 0;
      const a1 = next[i] ?? 0;
      const b1 = next[j] ?? 0;
      const before = (((b0 - a0) % 12) + 12) % 12;
      const after = (((b1 - a1) % 12) + 12) % 12;
      const moved = a1 !== a0 && b1 !== b0;
      const sameDirection = Math.sign(a1 - a0) === Math.sign(b1 - b0);
      if (moved && sameDirection && before === after && (before === 0 || before === 7)) return true;
    }
  }
  return false;
}

/** Kadenz in der Tonart mit zufälliger Lage und glatter Stimmführung (keine Quint-/Oktavparallelen). */
export function generateCadence(rng: Rng, key: KeyRef, options: CadenceOptions = {}): Cadence {
  const pattern = options.pattern
    ? cadencePattern(options.pattern)
    : rng.pick(cadencesFor(key.mode));
  if (pattern.mode !== key.mode) throw new Error(`Kadenz ${pattern.id} passt nicht zu ${key.mode}`);

  const center = options.center ?? 67;
  // Erster Akkord: Oberstimme eng um die Mitte. Danach darf sie wandern, wird aber sanft zurückgezogen.
  const firstTop = { low: center - 2, high: center + 9 };
  const laterTop = { low: center - 7, high: center + 12 };
  const bassLow = center - 31;
  const bassHigh = center - 14;

  const chords: VoicedChord[] = [];
  let prevBass: number | null = null;
  let prevUpper: number[] | null = null;

  pattern.steps.forEach((step, index) => {
    const { root, type } = diatonicChord(key, step.degree, step.seventh ?? false);
    const pcs = chordPitchClasses(root, type);
    const inversion = step.inversion ?? 0;
    const bassPc = pcs[inversion] ?? root;

    const bassOptions = placements(bassPc, bassLow, bassHigh);
    // Vierklang mit drei Oberstimmen: Quinte weglassen.
    const upperPcs = pcs.length > 3 ? pcs.filter((_, i) => i !== 2) : pcs;
    const window = prevUpper === null ? firstTop : laterTop;
    const voicings = closeVoicings(upperPcs, window.low, window.high);

    const combos: { bass: NoteName; upper: NoteName[] }[] = [];
    for (const b of bassOptions) {
      const bm = midiOf(b);
      for (const v of voicings) if (midiOf(v[0] ?? '') > bm + 2) combos.push({ bass: b, upper: v });
    }
    if (combos.length === 0) throw new Error(`Keine Lage für ${pattern.id} in ${key.tonic}`);

    let choice: { bass: NoteName; upper: NoteName[] };
    if (prevUpper === null || prevBass === null) {
      choice = rng.pick(combos);
    } else {
      const pu = prevUpper;
      const pb = prevBass;
      const scored = combos.map((combo) => {
        const bm = midiOf(combo.bass);
        const midis = combo.upper.map(midiOf);
        const movement = midis.reduce((sum, m, i) => sum + Math.abs(m - (pu[i] ?? m)), 0);
        const bassMove = Math.abs(bm - pb);
        const parallels = hasParallels([pb, ...pu], [bm, ...midis]) ? 100 : 0;
        const top = midis[midis.length - 1] ?? center;
        const drift = Math.max(0, Math.abs(top - (center + 3)) - 6) * 2;
        const bassLeap = bassMove > 7 ? 4 : 0;
        return {
          combo,
          score: movement + bassMove * 0.5 + bassLeap + parallels + drift + rng.next() * 0.01,
        };
      });
      scored.sort((a, b) => a.score - b.score);
      choice = (scored[0] ?? { combo: combos[0] ?? { bass: bassOptions[0] ?? '', upper: [] } })
        .combo;
    }
    const bass = choice.bass;
    const bassMidi = midiOf(bass);
    const upper = choice.upper;

    chords.push({
      root,
      type,
      inversion,
      bass,
      upper,
      beats: index === pattern.steps.length - 1 ? 2 : 1,
    });
    prevBass = bassMidi;
    prevUpper = upper.map(midiOf);
  });

  return { key, pattern, chords };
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
