import { VOICE_RANGES, type PitchedVoice } from '@/audio/types';
import { pickStart, type Range } from '@/generators/register';
import type { Rng } from '@/generators/rng';
import { accidentalCount, midiOf, midiToNote, type NoteName } from '@/theory/pitch';
import {
  intervalDef,
  spellInterval,
  type IntervalDirection,
  type IntervalId,
} from '@/theory/intervals';
import { PIANO_RANGE, rangeFor, REGISTER_RANGES } from '../shared';
import type { Register } from '../types';

export interface PlacedInterval {
  low: number;
  high: number;
  lowName: NoteName;
  highName: NoteName;
}

/**
 * Schreibt ein Intervall korrekt (z. B. es¹–ges¹ für die kleine Terz), vermeidet aber
 * Doppelvorzeichen: dann gilt die zweite Schreibweise oder die gebräuchliche.
 */
export function spellPlaced(
  start: NoteName,
  id: IntervalId,
  direction: IntervalDirection,
): PlacedInterval {
  const def = intervalDef(id);
  for (const spelling of [def.spelling, ...def.altSpellings]) {
    try {
      const s = spellInterval(start, id, direction, spelling);
      const ok =
        accidentalCount(s.low) < 2 &&
        accidentalCount(s.high) < 2 &&
        midiOf(s.high) - midiOf(s.low) === def.semitones;
      if (ok) return { low: midiOf(s.low), high: midiOf(s.high), lowName: s.low, highName: s.high };
    } catch {
      // nächste Schreibweise versuchen
    }
  }
  const startMidi = midiOf(start);
  const low = direction === 'down' ? startMidi - def.semitones : startMidi;
  const high = low + def.semitones;
  return { low, high, lowName: midiToNote(low), highName: midiToNote(high) };
}

/** Sucht einen Startton, sodass das Intervall in den Umfang passt. */
export function placeInterval(
  rng: Rng,
  register: Register,
  voice: PitchedVoice,
  id: IntervalId,
  direction: IntervalDirection,
): PlacedInterval {
  const span = intervalDef(id).semitones;
  const extent = direction === 'down' ? { below: span } : { above: span };
  const ranges: Range[] = [
    rangeFor(register, voice),
    VOICE_RANGES[voice],
    REGISTER_RANGES.wide,
    PIANO_RANGE,
  ];
  for (const range of ranges) {
    const start = pickStart(rng, range, extent);
    if (start !== null) return spellPlaced(start, id, direction);
  }
  throw new Error(`Intervall ${id} passt in keinen Umfang`);
}

/** Feste Lage für Beispiele: aufwärts und zusammen ab c¹, abwärts ab c². */
export function examplePlacement(id: IntervalId, direction: IntervalDirection): PlacedInterval {
  return spellPlaced(direction === 'down' ? 'C5' : 'C4', id, direction);
}
