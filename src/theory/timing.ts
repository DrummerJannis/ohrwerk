/**
 * Getappte Einsätze auswerten: Tipps den erwarteten Einsätzen zuordnen (Alignment mit
 * Toleranzfenster), Abweichungen zusammenfassen, auf ein Raster runden und Tempo schätzen.
 * Alle Zeiten in Sekunden, Abweichung = Tipp − Ziel (negativ = zu früh).
 */

export interface TapPair {
  targetIndex: number;
  tapIndex: number;
  target: number;
  tap: number;
  /** Tipp − Ziel in Sekunden (negativ = zu früh). */
  offset: number;
}

export interface Alignment {
  pairs: TapPair[];
  /** Ziele ohne passenden Tipp (Indizes in `targets`). */
  missed: number[];
  /** Tipps ohne passendes Ziel (Indizes in `taps`). */
  extra: number[];
}

/**
 * Ordnet Tipps den Zielen zu, in Reihenfolge und höchstens `window` Sekunden daneben.
 * Kostenminimal (dynamische Programmierung): Ein Treffer kostet seine Abweichung, ein
 * fehlender oder überzähliger Tipp kostet ein ganzes Fenster. So gewinnt immer die
 * Zuordnung mit den meisten und genauesten Treffern, auch wenn ein Tipp fehlt oder doppelt ist.
 */
export function alignTaps(
  targets: readonly number[],
  taps: readonly number[],
  window: number,
): Alignment {
  const n = targets.length;
  const m = taps.length;
  // cost[i][j]: beste Kosten für die ersten i Ziele und j Tipps.
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const move: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const at = (grid: number[][], i: number, j: number): number => grid[i]?.[j] ?? Infinity;
  const put = (grid: number[][], i: number, j: number, value: number) => {
    const row = grid[i];
    if (row) row[j] = value;
  };
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      if (i === 0 && j === 0) continue;
      // 0 = Treffer, 1 = Ziel verpasst, 2 = Tipp zu viel.
      let best = Infinity;
      let how = 0;
      if (i > 0 && j > 0) {
        const offset = Math.abs((taps[j - 1] ?? 0) - (targets[i - 1] ?? 0));
        if (offset <= window) {
          best = at(cost, i - 1, j - 1) + offset;
          how = 0;
        }
      }
      if (i > 0 && at(cost, i - 1, j) + window < best) {
        best = at(cost, i - 1, j) + window;
        how = 1;
      }
      if (j > 0 && at(cost, i, j - 1) + window < best) {
        best = at(cost, i, j - 1) + window;
        how = 2;
      }
      put(cost, i, j, best);
      put(move, i, j, how);
    }
  }

  const pairs: TapPair[] = [];
  const missed: number[] = [];
  const extra: number[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const how = i > 0 && j > 0 ? at(move, i, j) : i > 0 ? 1 : 2;
    if (how === 0) {
      const target = targets[i - 1] ?? 0;
      const tap = taps[j - 1] ?? 0;
      pairs.push({ targetIndex: i - 1, tapIndex: j - 1, target, tap, offset: tap - target });
      i--;
      j--;
    } else if (how === 1) {
      missed.push(i - 1);
      i--;
    } else {
      extra.push(j - 1);
      j--;
    }
  }
  return { pairs: pairs.reverse(), missed: missed.reverse(), extra: extra.reverse() };
}

/**
 * Toleranzfenster für die Zuordnung: höchstens `max` Sekunden, aber unter der Hälfte des
 * kürzesten Abstands zwischen zwei Zielen, damit ein Tipp nicht beim Nachbarn landet.
 */
export function alignWindow(targets: readonly number[], max = 0.2): number {
  let shortest = Infinity;
  for (let k = 1; k < targets.length; k++) {
    const gap = (targets[k] ?? 0) - (targets[k - 1] ?? 0);
    if (gap > 0) shortest = Math.min(shortest, gap);
  }
  return Math.min(max, shortest * 0.45);
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export interface TimingStats {
  count: number;
  /** Mittlere Abweichung in ms (negativ = du eilst). */
  meanMs: number;
  /** Streuung (Standardabweichung) in ms. */
  sdMs: number;
  medianMs: number;
  /** Größte Abweichung (Betrag) in ms. */
  maxAbsMs: number;
}

/** Kennzahlen aus Abweichungen in Sekunden; null ohne Werte. */
export function timingStats(offsets: readonly number[]): TimingStats | null {
  if (offsets.length === 0) return null;
  const ms = offsets.map((o) => o * 1000);
  const mean = ms.reduce((a, b) => a + b, 0) / ms.length;
  const variance = ms.reduce((a, b) => a + (b - mean) ** 2, 0) / ms.length;
  return {
    count: ms.length,
    meanMs: mean,
    sdMs: Math.sqrt(variance),
    medianMs: median(ms) ?? 0,
    maxAbsMs: ms.reduce((max, v) => Math.max(max, Math.abs(v)), 0),
  };
}

export type Tendency = 'early' | 'late' | 'steady';

/** Eilst du, schleppst du oder liegst du im Mittel auf dem Schlag? */
export function tendency(meanMs: number, thresholdMs = 10): Tendency {
  if (meanMs < -thresholdMs) return 'early';
  if (meanMs > thresholdMs) return 'late';
  return 'steady';
}

/** Nächster Rasterpunkt (Index) zu `time` bei Rasterweite `grid` ab `origin`, mit Rest. */
export function quantize(time: number, grid: number, origin = 0): { index: number; error: number } {
  const index = Math.round((time - origin) / grid);
  return { index, error: time - (origin + index * grid) };
}

/**
 * Tempo aus freien Tipps (BPM): Ausgleichsgerade durch die Tippzeiten (Tipp-Nummer → Zeit),
 * robust gegen einzelne Wackler. Braucht mindestens vier Tipps.
 */
export function tempoFromTaps(taps: readonly number[]): number | null {
  if (taps.length < 4) return null;
  const n = taps.length;
  const meanX = (n - 1) / 2;
  const meanY = taps.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  taps.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  const slope = num / den;
  return slope > 0 ? 60 / slope : null;
}

/** Womit getippt wird: Jede Eingabeart hat ihre eigene Latenz. */
export type TapInput = 'keyboard' | 'touch' | 'mouse' | 'midi';
export const TAP_INPUTS: readonly TapInput[] = ['keyboard', 'touch', 'mouse', 'midi'];

/** Gültiger Bereich für eine gemessene Tipp-Latenz in ms. */
export const TAP_LATENCY_RANGE = { min: -80, max: 250 } as const;
