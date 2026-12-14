import type { Musical } from '@/audio/plan';
import type { Range } from '@/generators/register';
import type { Rng } from '@/generators/rng';

/** Zufälliger Startton, sodass `span` Halbtöne nach oben noch in den Umfang passen. */
export function pickLow(rng: Rng, range: Range, span: number): number {
  const top = Math.max(range.low, range.high - Math.ceil(span));
  return rng.int(range.low, top);
}

/** Zwei Töne nacheinander mit kurzer Pause; Tonhöhen dürfen Nachkommastellen haben (Cent). */
export function twoTones(first: number, second: number, beats = 1.25, gap = 0.5): Musical {
  return {
    notes: [
      { beat: 0, beats, pitch: first, tag: 'n0' },
      { beat: beats + gap, beats, pitch: second, tag: 'n1' },
    ],
    markers: [
      { beat: 0, id: 'n0' },
      { beat: beats + gap, id: 'n1' },
    ],
    length: beats * 2 + gap,
  };
}

/** Abstand zweier Pitch-Klassen im Quintenkreis-freien Halbtonkreis (0–6). */
export function circularDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 12;
  return Math.min(d, 12 - d);
}

export function parseIntPart(value: string | undefined): number | null {
  if (value === undefined || !/^-?\d+$/.test(value)) return null;
  return Number(value);
}
