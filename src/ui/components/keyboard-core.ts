import { isBlackKey } from '@/theory/pitch';

/** Die weiße Taste auf oder unter `midi`. */
export function whiteBelow(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m -= 1;
  return m;
}

/** Die weiße Taste auf oder über `midi`. */
export function whiteAbove(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m += 1;
  return m;
}

/**
 * Kernbereich einer Melodie (D-158): alle ihre Töne und die Oktave über dem Grundton, ohne Luft.
 * Die Oktave gehört immer dazu, damit die Ränder bei Melodien darin nichts über die Töne verraten.
 * `floor` ist der tiefste erlaubte Ton (bei zwei Händen die Trennstelle).
 */
export function melodyCore(
  notes: readonly number[],
  tonic: number,
  floor = 21,
): readonly [number, number] {
  const all = [...notes, tonic, tonic + 12];
  return [Math.max(floor, Math.min(...all)), Math.max(...all)];
}

/**
 * Kernbereich, wie ihn die Klaviatur braucht: auf weiße Tasten gerundet und innerhalb der
 * Klaviatur von `low` bis `high`.
 */
export function fitCore(
  core: readonly [number, number],
  low: number,
  high: number,
): readonly [number, number] {
  return [Math.max(low, whiteBelow(core[0])), Math.min(high, whiteAbove(core[1]))];
}
