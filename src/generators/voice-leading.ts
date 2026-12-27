import {
  chordPitchClasses,
  midiOf,
  midiOrNull,
  parsePitchClass,
  type ChordRef,
  type ChordTypeId,
  type NoteName,
  type PitchClass,
} from '@/theory';
import type { Rng } from './rng';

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

/** Alle Lagen einer Tonklasse zwischen low und high (Lagen außerhalb von MIDI 0–127 fallen weg). */
export function placements(pc: PitchClass, low: number, high: number): NoteName[] {
  const clean = parsePitchClass(pc).pc;
  const result: NoteName[] = [];
  for (let oct = Math.floor(low / 12) - 2; oct <= Math.floor(high / 12) + 1; oct++) {
    const note = `${clean}${String(oct)}`;
    const m = midiOrNull(note);
    if (m !== null && m >= low && m <= high) result.push(note);
  }
  return result;
}

/** Enge Lagen (Spannweite < Oktave) der Tonklassen, Oberstimme innerhalb [topLow, topHigh]. */
export function closeVoicings(
  pcs: readonly PitchClass[],
  topLow: number,
  topHigh: number,
): NoteName[][] {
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

export function hasParallels(prev: readonly number[], next: readonly number[]): boolean {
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

/**
 * Satz: klassisch drei Oberstimmen ohne Quint- und Oktavparallelen (Septakkorde ohne Quinte),
 * Pop wie klassisch, aber Parallelen erlaubt, Jazz alle vier Töne der Vierklänge in den Oberstimmen.
 */
export type VoicingStyle = 'classic' | 'pop' | 'jazz';

export interface VoiceOptions {
  /** MIDI-Mitte der Oberstimmen (Standard 67 = g¹). Der Bass liegt etwa anderthalb Oktaven tiefer. */
  center?: number;
  style?: VoicingStyle;
  /** Schläge je Akkord (Standard 1, der letzte 2). */
  beats?: (index: number, count: number) => number;
  /** Für Fehlermeldungen. */
  label?: string;
}

const defaultBeats = (index: number, count: number) => (index === count - 1 ? 2 : 1);

/** Setzt Akkorde mit glatter Stimmführung: kleinste Bewegung, Oberstimme bleibt in der Lage. */
export function voiceChords(
  rng: Rng,
  chords: readonly ChordRef[],
  options: VoiceOptions = {},
): VoicedChord[] {
  const center = options.center ?? 67;
  const style = options.style ?? 'classic';
  const beatsOf = options.beats ?? defaultBeats;
  // Erster Akkord: Oberstimme eng um die Mitte. Danach darf sie wandern, wird aber sanft zurückgezogen.
  const firstTop = { low: center - 2, high: center + 9 };
  const laterTop = { low: center - 7, high: center + 12 };
  const bassLow = center - 31;
  const bassHigh = center - 14;

  const result: VoicedChord[] = [];
  let prevBass: number | null = null;
  let prevUpper: number[] | null = null;

  chords.forEach((chord, index) => {
    const { root, type } = chord;
    const pcs = chordPitchClasses(root, type);
    const inversion = chord.inversion ?? 0;
    const bassPc: PitchClass = pcs[inversion] ?? root;

    const bassOptions = placements(bassPc, bassLow, bassHigh);
    // Vierklang mit drei Oberstimmen: Quinte weglassen (außer im Jazz-Satz).
    const upperPcs = pcs.length > 3 && style !== 'jazz' ? pcs.filter((_, i) => i !== 2) : pcs;
    const window = prevUpper === null ? firstTop : laterTop;
    const voicings = closeVoicings(upperPcs, window.low, window.high);

    const combos: { bass: NoteName; upper: NoteName[] }[] = [];
    for (const b of bassOptions) {
      const bm = midiOf(b);
      for (const v of voicings) if (midiOf(v[0] ?? '') > bm + 2) combos.push({ bass: b, upper: v });
    }
    if (combos.length === 0)
      throw new Error(
        `Keine Lage für ${options.label ?? `${root}${type}`} (Akkord ${String(index + 1)})`,
      );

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
        const parallels =
          style === 'classic' && hasParallels([pb, ...pu], [bm, ...midis]) ? 100 : 0;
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

    result.push({
      root,
      type,
      inversion,
      bass: choice.bass,
      upper: choice.upper,
      beats: beatsOf(index, chords.length),
    });
    prevBass = midiOf(choice.bass);
    prevUpper = choice.upper.map(midiOf);
  });

  return result;
}
