import type { Musical } from '@/audio/plan';
import { VOICE_RANGES, type PitchedVoice } from '@/audio/types';
import { intersectRanges, type Range } from '@/generators/register';
import type { Rng } from '@/generators/rng';
import type { ExerciseConfig, GenContext, ItemKey, ParamValue, Register } from './types';

/** Tonumfänge der Lagen (MIDI, inklusive). „eng“ bleibt um das eingestrichene c. */
export const REGISTER_RANGES: Record<Register, Range> = {
  narrow: { low: 55, high: 79 },
  normal: { low: 48, high: 84 },
  wide: { low: 40, high: 91 },
};

/** Ganzer Klavierumfang als letzter Ausweg. */
export const PIANO_RANGE: Range = { low: 21, high: 108 };

/** Umfang für eine Klangfarbe in einer Lage (Schnittmenge, sonst die Lage selbst). */
export function rangeFor(register: Register, voice: PitchedVoice): Range {
  return (
    intersectRanges(REGISTER_RANGES[register], VOICE_RANGES[voice]) ?? REGISTER_RANGES[register]
  );
}

export function pickVoice(config: ExerciseConfig, rng: Rng): PitchedVoice {
  return config.voices.length > 0 ? rng.pick(config.voices) : 'piano';
}

/** Zielkarte aus dem Kontext, sonst zufällig aus der Config. */
export function pickItem(config: ExerciseConfig, rng: Rng, ctx?: GenContext): ItemKey {
  if (ctx?.target !== undefined) return ctx.target;
  if (config.items.length === 0) throw new Error('Config ohne Karten');
  return rng.pick(config.items);
}

/** Verschiebt eine Musik um `beats` Schläge nach hinten. */
export function shiftMusical(musical: Musical, beats: number): Musical {
  const shifted: Musical = {
    notes: musical.notes.map((n) => ({ ...n, beat: n.beat + beats })),
  };
  if (musical.length !== undefined) shifted.length = musical.length + beats;
  if (musical.markers)
    shifted.markers = musical.markers.map((m) => ({ ...m, beat: m.beat + beats }));
  return shifted;
}

/** Länge einer Musik in Schlägen. */
export function musicalLength(musical: Musical): number {
  return musical.length ?? musical.notes.reduce((max, n) => Math.max(max, n.beat + n.beats), 0);
}

/** Hängt Musikstücke mit `gap` Schlägen Pause aneinander. */
export function joinMusical(parts: readonly Musical[], gap = 1): Musical {
  const notes: Musical['notes'] = [];
  const markers: NonNullable<Musical['markers']> = [];
  let offset = 0;
  parts.forEach((part, i) => {
    const shifted = shiftMusical(part, offset);
    notes.push(...shifted.notes);
    if (shifted.markers) markers.push(...shifted.markers);
    offset += musicalLength(part) + (i < parts.length - 1 ? gap : 0);
  });
  const joined: Musical = { notes, length: offset };
  if (markers.length > 0) joined.markers = markers;
  return joined;
}

export function stringParam(config: ExerciseConfig, key: string, fallback: string): string {
  const value: ParamValue | undefined = config.params?.[key];
  return typeof value === 'string' ? value : fallback;
}

export function listParam(config: ExerciseConfig, key: string): readonly string[] | undefined {
  const value: ParamValue | undefined = config.params?.[key];
  return Array.isArray(value) ? (value as readonly string[]) : undefined;
}

/** Eindeutige Werte in Einfügereihenfolge. */
export function unique<T>(values: Iterable<T>): T[] {
  return [...new Set(values)];
}
