import {
  midiOf,
  midiOrNull,
  midiToNote,
  nearestNote,
  parsePitchClass,
  type NoteName,
  type PitchClass,
} from '@/theory';
import type { Rng } from './rng';

/** Tonumfang als MIDI-Grenzen (beide inklusive). */
export interface Range {
  low: number;
  high: number;
}

export function rangeOf(low: NoteName, high: NoteName): Range {
  return { low: midiOf(low), high: midiOf(high) };
}

export function intersectRanges(...ranges: Range[]): Range | null {
  const low = Math.max(...ranges.map((r) => r.low));
  const high = Math.min(...ranges.map((r) => r.high));
  return low <= high ? { low, high } : null;
}

export function inRange(midi: number, range: Range): boolean {
  return midi >= range.low && midi <= range.high;
}

/**
 * Wählt einen Startton, sodass ein Gebilde mit Ausdehnung `below` Halbtönen unter und
 * `above` Halbtönen über dem Startton vollständig im Umfang liegt.
 * Ist `pitchClasses` gesetzt, wird nur unter diesen Tonklassen gewählt.
 * Gibt null zurück, wenn nichts passt.
 */
export function pickStart(
  rng: Rng,
  range: Range,
  extent: { below?: number; above?: number },
  pitchClasses?: readonly PitchClass[],
): NoteName | null {
  const below = extent.below ?? 0;
  const above = extent.above ?? 0;
  const low = range.low + below;
  const high = range.high - above;
  if (low > high) return null;

  if (!pitchClasses || pitchClasses.length === 0) {
    // Ohne Vorgabe: gebräuchliche Schreibweise (Cis, Es, Fis, As, B).
    return midiToNote(rng.int(low, high));
  }

  const candidates: NoteName[] = [];
  for (const pc of pitchClasses) {
    const clean = parsePitchClass(pc).pc;
    for (let oct = Math.floor(low / 12) - 2; oct <= Math.floor(high / 12) + 1; oct++) {
      const note = `${clean}${String(oct)}`;
      const midi = midiOrNull(note);
      if (midi !== null && midi >= low && midi <= high) candidates.push(note);
    }
  }
  return candidates.length > 0 ? rng.pick(candidates) : null;
}

/** Rückt eine Tonklasse in die Lage, die einer Ziel-Mitte am nächsten ist. */
export function placeNear(pc: PitchClass, centerMidi: number): NoteName {
  return nearestNote(pc, centerMidi);
}

export function rangeCenter(range: Range): number {
  return Math.round((range.low + range.high) / 2);
}
