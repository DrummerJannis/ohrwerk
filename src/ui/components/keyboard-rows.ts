import { isBlackKey } from '@/theory/pitch';

/** Mindestbreite einer weißen Taste, damit sie mit dem Finger sicher zu treffen ist. */
export const ROW_KEY_WIDTH = 40;
/** Querformat auf dem Handy: Höhe ist knapp, schmalere Tasten in einer Reihe sind besser. */
export const COMPACT_KEY_WIDTH = 30;
/** In Reihen dürfen Tasten etwas schmaler sein: zwei Reihen sind übersichtlicher als drei. */
export const ROW_SQUEEZE = 0.92;
/**
 * Kernbereich einer Klaviatur (D-157): Dort dürfen die Tasten bis gut 34 px schmal werden statt
 * knapp 37, damit neun weiße Tasten auch bei 360 und 375 px Breite in einer Reihe stehen. Eine
 * Reihe, in der höher immer rechts liegt, wiegt beim Nachspielen mehr als drei Pixel Breite.
 */
export const CORE_KEY_WIDTH = 37;
/** Mehr Reihen werden zu hoch; dann lieber eine scrollbare Reihe. */
export const MAX_ROWS = 4;

export type KeyRange = readonly [low: number, high: number];

/**
 * Passen so viele weiße Tasten nebeneinander in die Breite? Wie bei den Reihen dürfen sie dafür
 * etwas schmaler werden (`ROW_SQUEEZE`). Die Klaviatur muss dieselbe Regel nutzen wie
 * `keyboardRows`: Sonst gilt eine Reihe hier als passend, wird dort aber breiter gezeichnet und
 * scrollt seitlich, sodass Randtasten aus dem Bild rutschen.
 */
export function fitsInRow(
  whiteCount: number,
  width: number,
  minKey: number = ROW_KEY_WIDTH,
): boolean {
  return width > 0 && whiteCount * minKey * ROW_SQUEEZE <= width;
}

/**
 * Teilt eine Klaviatur in Reihen, wenn sie nicht in die verfügbare Breite passt (Handy hochkant).
 * Getrennt wird nur vor C oder F – dort liegt keine schwarze Taste dazwischen. Die Reihen sind
 * möglichst gleich lang; zurück kommen sie von tief nach hoch.
 *
 * Unbekannte Breite (0, z. B. vor dem ersten Messen) oder zu viele Reihen: eine Reihe.
 */
export function keyboardRows(
  low: number,
  high: number,
  width: number,
  minKey: number = ROW_KEY_WIDTH,
): KeyRange[] {
  const whites: number[] = [];
  for (let midi = low; midi <= high; midi++) if (!isBlackKey(midi)) whites.push(midi);
  const count = whites.length;
  if (width <= 0 || count * minKey <= width) return [[low, high]];

  const perRow = Math.max(5, Math.floor(width / (minKey * ROW_SQUEEZE)));
  const cuts: number[] = [];
  for (let i = 1; i < count; i++) {
    const pc = (whites[i] ?? 0) % 12;
    if (pc === 0 || pc === 5) cuts.push(i);
  }

  for (let rows = Math.ceil(count / perRow); rows <= MAX_ROWS; rows++) {
    const best = bestCuts(count, rows - 1, cuts);
    if (!best) continue;
    const starts = [0, ...best];
    const lengths = starts.map((s, i) => (starts[i + 1] ?? count) - s);
    if (Math.max(...lengths) > perRow) continue;
    return starts.map((s, i) => {
      const next = starts[i + 1];
      const rowLow = i === 0 ? low : (whites[s] ?? low);
      const rowHigh = next === undefined ? high : (whites[next] ?? high) - 1;
      return [rowLow, rowHigh] as const;
    });
  }
  return [[low, high]];
}

/** Wählt `n` Trennstellen so, dass die längste Reihe möglichst kurz und alle ähnlich lang sind. */
function bestCuts(count: number, n: number, cuts: readonly number[]): number[] | null {
  let best: number[] | null = null;
  let bestKey: [number, number] = [Infinity, Infinity];
  const choose = (from: number, picked: number[]) => {
    if (picked.length === n) {
      const starts = [0, ...picked];
      const lengths = starts.map((s, i) => (starts[i + 1] ?? count) - s);
      const key: [number, number] = [
        Math.max(...lengths),
        Math.max(...lengths) - Math.min(...lengths),
      ];
      if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) {
        best = [...picked];
        bestKey = key;
      }
      return;
    }
    for (let i = from; i < cuts.length; i++) choose(i + 1, [...picked, cuts[i] ?? 0]);
  };
  choose(0, []);
  return best;
}
