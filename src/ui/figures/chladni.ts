/**
 * Klangfiguren nach Ernst Chladni: Sand auf einer schwingenden Platte sammelt sich dort,
 * wo die Platte stillsteht (Knotenlinien). Für die Darstellung reicht die bekannte Näherung
 * der quadratischen Platte:
 *
 *   f(x, y) = cos(nπx)·cos(mπy) ± cos(mπx)·cos(nπy),   x, y ∈ [−1, 1]
 *
 * Die Figuren sind Gestaltung, keine Messung: Jede Antwort bekommt immer dieselbe Figur
 * (Wiedererkennung), Einheiten auf dem Kurspfad werden von Figur zu Figur reicher.
 */
import { createRng, type Rng } from '@/generators/rng';

/** Element an Stelle i; wirft statt `undefined` (die Indizes hier sind immer gültig). */
function item<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`Index ${String(index)} außerhalb der Liste`);
  return value;
}

export interface PlateMode {
  m: number;
  n: number;
  sign: 1 | -1;
}

/** Schwingung an einer Stelle der Platte (0 = Knotenlinie, dort liegt der Sand). */
export function field(mode: PlateMode, x: number, y: number): number {
  const { m, n, sign } = mode;
  return (
    Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) +
    sign * Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)
  );
}

/**
 * Alle Figuren nach Reichtum geordnet: wenige große Felder zuerst, feine Muster zuletzt.
 * m < n; bei gleicher Summe zuerst das Minus-Muster (Diagonalen), dann das Plus-Muster (Ringe).
 */
export const MODES: readonly PlateMode[] = (() => {
  const list: PlateMode[] = [];
  for (let n = 2; n <= 10; n++) {
    for (let m = 1; m < n; m++) {
      list.push({ m, n, sign: -1 }, { m, n, sign: 1 });
    }
  }
  return list.sort((a, b) => a.m + a.n - (b.m + b.n) || a.n - b.n || a.sign - b.sign);
})();

/** Figur Nummer `index` (von einfach nach reich, danach von vorn). */
export function pathMode(index: number): PlateMode {
  const i = Math.max(0, Math.floor(index));
  return item(MODES, i % MODES.length);
}

/** Reichste Figur, die auf einem kleinen Pfadknoten noch lesbar ist. */
const PATH_RICHEST = 27;

/**
 * Figur einer Einheit auf dem Kurspfad: Die erste Einheit hat die einfachste Figur, die letzte
 * die reichste noch lesbare. Dazwischen wird gleichmäßig verteilt.
 */
export function unitMode(index: number, total: number): PlateMode {
  if (total <= 1) return pathMode(0);
  const last = Math.min(PATH_RICHEST, total - 1);
  const position = Math.min(Math.max(0, index), total - 1) / (total - 1);
  return pathMode(Math.round(position * last));
}

/** FNV-1a, 32 Bit: kleine, stabile Prüfsumme für Texte. */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Einfache bis mittlere Figuren: auch als kleines Zeichen auf einem Knopf lesbar. */
const KEY_MODES = MODES.filter((mode) => mode.m + mode.n >= 3 && mode.m + mode.n <= 6);

/** Feste Figur für eine Antwort oder einen Tag: gleicher Text, gleiche Figur. */
export function keyMode(key: string): PlateMode {
  return item(KEY_MODES, hash32(key) % KEY_MODES.length);
}

function findMode(m: number, n: number, sign: 1 | -1): PlateMode {
  const mode = MODES.find((x) => x.m === m && x.n === n && x.sign === sign);
  if (!mode) throw new Error(`Keine Figur ${String(m)},${String(n)}`);
  return mode;
}

/**
 * Figuren, die auch als kleines Zeichen (18–24 px) klar verschieden aussehen, die deutlichsten
 * zuerst: Raute mit Kreis, Kreuz mit Bögen, Gitter mit Kreis, Blüte, Quadrat mit Kreuz, …
 * Danach folgen alle übrigen Moden, damit auch lange Auswahllisten verschiedene Figuren haben.
 */
const GLYPH_MODES: readonly PlateMode[] = (() => {
  const picked = (
    [
      [1, 2, 1],
      [1, 2, -1],
      [1, 3, 1],
      [2, 3, 1],
      [1, 3, -1],
      [2, 3, -1],
      [2, 4, -1],
      [2, 4, 1],
      [3, 4, 1],
      [1, 4, -1],
      [1, 4, 1],
      [3, 4, -1],
    ] as const
  ).map(([m, n, sign]) => findMode(m, n, sign));
  return [...picked, ...MODES.filter((mode) => !picked.includes(mode))];
})();

/**
 * Figuren für die Antworten einer Frage: sortiert nach Wert bekommt jede Antwort die nächste der
 * gut unterscheidbaren Figuren. So sehen die Knöpfe einer Frage immer verschieden aus, und
 * dieselbe Auswahl zeigt in jeder Frage dieselben Figuren (die Knopf-Reihenfolge zählt nicht).
 */
export function choiceModes(values: readonly string[]): Map<string, PlateMode> {
  const out = new Map<string, PlateMode>();
  [...new Set(values)].sort().forEach((value, index) => {
    out.set(value, item(GLYPH_MODES, index % GLYPH_MODES.length));
  });
  return out;
}

/**
 * Feste Figur Nummer `index` aus den gut unterscheidbaren Zeichenfiguren, etwa eine je Kurs
 * (D-180): Die ersten zwölf sehen auch klein deutlich verschieden aus.
 */
export function glyphMode(index: number): PlateMode {
  return item(GLYPH_MODES, Math.max(0, Math.floor(index)) % GLYPH_MODES.length);
}

/** Rand der Platte (Einheitskreis, etwas eingerückt). */
export const PLATE_RADIUS = 0.94;

/** Gleichverteilter Punkt auf der Platte. */
function scatterPoint(rng: Rng): [number, number] {
  const r = PLATE_RADIUS * Math.sqrt(rng.next());
  const a = rng.next() * Math.PI * 2;
  return [r * Math.cos(a), r * Math.sin(a)];
}

/** Lose verstreuter Sand: Paare (x, y) in einem Float32Array. */
export function scatter(count: number, seed: number): Float32Array {
  const rng = createRng(seed);
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const [x, y] = scatterPoint(rng);
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
  return out;
}

function clampToPlate(x: number, y: number): [number, number] {
  const r = Math.hypot(x, y);
  if (r <= PLATE_RADIUS) return [x, y];
  const k = (PLATE_RADIUS - 0.002) / r;
  return [x * k, y * k];
}

/** Schritte, in denen sich der Sand von losem Streuen bis zur fertigen Figur rüttelt. */
export const SETTLE_ITERATIONS = 140;

/**
 * Ein Rüttelschritt (Nummer `it` von `iterations`): Jedes Korn springt zufällig, umso weiter,
 * je stärker die Platte an seiner Stelle schwingt. Wo sie stillsteht, bleibt es liegen.
 * Ändert `points` direkt; mit `indices` rütteln nur diese Körner.
 */
export function settleStep(
  mode: PlateMode,
  points: Float32Array,
  rng: Rng,
  it: number,
  iterations = SETTLE_ITERATIONS,
  indices: ArrayLike<number> | null = null,
): void {
  // Große Sprünge am Anfang, feines Einrütteln am Ende.
  const k = 0.16 * (1 - it / iterations) + 0.012;
  const total = indices ? indices.length : points.length / 2;
  for (let n = 0; n < total; n++) {
    const i = indices ? (indices[n] ?? 0) : n;
    const x = points[i * 2] ?? 0;
    const y = points[i * 2 + 1] ?? 0;
    const amp = Math.abs(field(mode, x, y)) / 2;
    if (amp < 0.004) continue;
    const step = amp * k;
    const [nx, ny] = clampToPlate(x + (rng.next() * 2 - 1) * step, y + (rng.next() * 2 - 1) * step);
    points[i * 2] = nx;
    points[i * 2 + 1] = ny;
  }
}

/**
 * Lässt den Sand von `from` aus auf die Knotenlinien wandern (alle Rüttelschritte auf einmal).
 * Ergebnis sind die Zielpositionen (gleiche Länge wie `from`).
 */
export function settle(
  mode: PlateMode,
  from: Float32Array,
  seed: number,
  iterations = SETTLE_ITERATIONS,
  indices: ArrayLike<number> | null = null,
): Float32Array {
  const rng = createRng(seed);
  const out = Float32Array.from(from);
  for (let it = 0; it < iterations; it++) settleStep(mode, out, rng, it, iterations, indices);
  return out;
}

/** Mittlere Schwingung an den Kornpositionen (0 = alles auf Knotenlinien). */
export function meanAmplitude(mode: PlateMode, points: Float32Array): number {
  let sum = 0;
  const count = points.length / 2;
  for (let i = 0; i < count; i++) {
    sum += Math.abs(field(mode, points[i * 2] ?? 0, points[i * 2 + 1] ?? 0)) / 2;
  }
  return count > 0 ? sum / count : 0;
}

type Pt = [number, number];

/**
 * Knotenlinien als SVG-Pfad im Koordinatensystem 0…100 (Marching Squares auf einem Raster,
 * nur innerhalb der Platte). Zusammenhängende Stücke werden zu Linienzügen verbunden.
 */
export function nodalPath(mode: PlateMode, resolution = 36): string {
  const res = Math.max(8, Math.floor(resolution));
  const size = 2 / res;
  // Das Raster ist in x leicht versetzt, damit keine Rasterpunkte genau auf einer Diagonalen
  // liegen: Dort ist f exakt 0 und das Vorzeichen würde zufällig flackern.
  const shift = 0.31 * size;
  const value = (i: number, j: number) => field(mode, -1 + shift + i * size, -1 + j * size);
  const grid: number[][] = [];
  for (let i = 0; i <= res; i++) {
    const col: number[] = [];
    for (let j = 0; j <= res; j++) col.push(value(i, j));
    grid.push(col);
  }
  const at = (i: number, j: number) => grid[i]?.[j] ?? 0;
  const lerp = (a: number, b: number) => (a === b ? 0.5 : a / (a - b));
  const segments: [Pt, Pt][] = [];

  for (let i = 0; i < res; i++) {
    for (let j = 0; j < res; j++) {
      const x0 = -1 + shift + i * size;
      const y0 = -1 + j * size;
      // Ecken: a links oben, b rechts oben, c rechts unten, d links unten.
      const a = at(i, j);
      const b = at(i + 1, j);
      const c = at(i + 1, j + 1);
      const d = at(i, j + 1);
      const top: Pt = [x0 + lerp(a, b) * size, y0];
      const right: Pt = [x0 + size, y0 + lerp(b, c) * size];
      const bottom: Pt = [x0 + lerp(d, c) * size, y0 + size];
      const left: Pt = [x0, y0 + lerp(a, d) * size];
      const code = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
      const centre = (a + b + c + d) / 4;
      switch (code) {
        case 1:
        case 14:
          segments.push([left, bottom]);
          break;
        case 2:
        case 13:
          segments.push([bottom, right]);
          break;
        case 3:
        case 12:
          segments.push([left, right]);
          break;
        case 4:
        case 11:
          segments.push([top, right]);
          break;
        case 6:
        case 9:
          segments.push([top, bottom]);
          break;
        case 7:
        case 8:
          segments.push([left, top]);
          break;
        case 5:
          if (centre > 0) segments.push([left, top], [bottom, right]);
          else segments.push([left, bottom], [top, right]);
          break;
        case 10:
          if (centre > 0) segments.push([left, bottom], [top, right]);
          else segments.push([left, top], [bottom, right]);
          break;
        default:
          break;
      }
    }
  }

  const inside = ([p, q]: [Pt, Pt]) =>
    Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) <= PLATE_RADIUS;
  const kept = segments.filter(inside);

  // Stücke zu Linienzügen verbinden (Endpunkte auf 1e-6 gerundet als Schlüssel).
  const key = (p: Pt) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
  const byPoint = new Map<string, number[]>();
  kept.forEach(([p, q], index) => {
    for (const k of [key(p), key(q)]) {
      const list = byPoint.get(k);
      if (list) list.push(index);
      else byPoint.set(k, [index]);
    }
  });
  const used = new Uint8Array(kept.length);
  const scale = (v: number) => ((v + 1) * 50).toFixed(1);
  const parts: string[] = [];
  for (let start = 0; start < kept.length; start++) {
    if (used[start]) continue;
    used[start] = 1;
    const [p0, q0] = item(kept, start);
    const line: Pt[] = [p0, q0];
    // In beide Richtungen verlängern.
    for (const forward of [true, false]) {
      for (;;) {
        const end = forward ? line[line.length - 1] : line[0];
        if (!end) break;
        const next = (byPoint.get(key(end)) ?? []).find((index) => !used[index]);
        if (next === undefined) break;
        used[next] = 1;
        const [p, q] = item(kept, next);
        const other = key(p) === key(end) ? q : p;
        if (forward) line.push(other);
        else line.unshift(other);
      }
    }
    parts.push(
      line.map((pt, index) => `${index === 0 ? 'M' : 'L'}${scale(pt[0])} ${scale(pt[1])}`).join(''),
    );
  }
  return parts.join('');
}

const pathCache = new Map<string, string>();

/** Wie {@link nodalPath}, aber zwischengespeichert. */
export function cachedNodalPath(mode: PlateMode, resolution = 36): string {
  const id = `${String(mode.m)}:${String(mode.n)}:${String(mode.sign)}:${String(resolution)}`;
  let path = pathCache.get(id);
  if (path === undefined) {
    path = nodalPath(mode, resolution);
    pathCache.set(id, path);
  }
  return path;
}
