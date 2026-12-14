import type { Musical } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { pickStart, type Range } from '@/generators/register';
import type { Rng } from '@/generators/rng';
import { intervalSemitones } from '@/generators/voicing';
import { midiOf, type NoteName } from '@/theory/pitch';
import { isScaleId, SCALES, scaleDef, type ScaleId } from '@/theory/scales';
import { PIANO_RANGE, rangeFor, REGISTER_RANGES } from '../shared';
import type { Register } from '../types';

/** Alle Tonleitern in der festen Reihenfolge der Theorie. */
export const ALL_SCALES: readonly ScaleId[] = SCALES.map((s) => s.id);

/** Die sieben Kirchentonarten in der üblichen Reihenfolge. */
export const MODES: readonly ScaleId[] = [
  'ionisch',
  'dorisch',
  'phrygisch',
  'lydisch',
  'mixolydisch',
  'aeolisch',
  'lokrisch',
];

export function sortScales(ids: readonly ScaleId[]): ScaleId[] {
  return [...new Set(ids)].sort((a, b) => ALL_SCALES.indexOf(a) - ALL_SCALES.indexOf(b));
}

export function parseScaleList(values: readonly string[] | undefined): ScaleId[] {
  return (values ?? []).filter(isScaleId);
}

/** Halbtonlagen einer Tonleiter über dem Grundton (0–11). */
export function scaleChromas(id: ScaleId): Set<number> {
  return new Set(scaleDef(id).intervals.map((iv) => ((intervalSemitones(iv) % 12) + 12) % 12));
}

/** Ähnlichkeit zweier Tonleitern: Anteil gemeinsamer Töne (Jaccard). */
export function scaleSimilarity(a: ScaleId, b: ScaleId): number {
  const x = scaleChromas(a);
  const y = scaleChromas(b);
  let shared = 0;
  for (const c of x) if (y.has(c)) shared++;
  return shared / (x.size + y.size - shared);
}

/** Umfänge zum Platzieren: Lage und Klangfarbe, dann weiter, zuletzt das Klavier. */
export function scaleRanges(register: Register, voice: PitchedVoice): Range[] {
  return [rangeFor(register, voice), REGISTER_RANGES.wide, PIANO_RANGE];
}

/** Grundton so wählen, dass `below` Halbtöne darunter und `above` darüber Platz haben. */
export function placeTonic(
  rng: Rng,
  ranges: readonly Range[],
  extent: { below?: number; above?: number },
): NoteName {
  for (const range of ranges) {
    const tonic = pickStart(rng, range, extent);
    if (tonic !== null) return tonic;
  }
  return 'C4';
}

/** Tonleiter als Tonfolge: gleichmäßige Achtel, der letzte Ton länger. */
export function scaleMusical(pitches: readonly number[], beats = 0.5, lastBeats = 1.5): Musical {
  const notes = pitches.map((pitch, i) => ({
    beat: i * beats,
    beats: i === pitches.length - 1 ? lastBeats : beats,
    pitch,
    tag: `n${String(i)}`,
  }));
  return { notes, length: (pitches.length - 1) * beats + lastBeats };
}

export function midis(notes: readonly NoteName[]): number[] {
  return notes.map(midiOf);
}
