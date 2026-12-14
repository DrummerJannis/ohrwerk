/** Seedbarer Zufallsgenerator (mulberry32). Gleicher Seed → gleiche Folge. */
export interface Rng {
  /** Gleichverteilt in [0, 1). */
  next(): number;
  /** Ganzzahl in [min, max] (beide inklusive). */
  int(min: number, max: number): number;
  /** Zufälliges Element; wirft bei leerer Liste. */
  pick<T>(items: readonly T[]): T;
  /** Element nach Gewichten (gleiche Länge, Gewichte ≥ 0, Summe > 0). */
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  /** Neue, gemischte Kopie (Fisher-Yates). */
  shuffle<T>(items: readonly T[]): T[];
  /** true mit Wahrscheinlichkeit p. */
  chance(p: number): boolean;
  /** Unabhängiger Kind-Generator (z. B. pro Frage). */
  fork(): Rng;
  readonly seed: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed: number): Rng {
  const next = mulberry32(seed);
  const rng: Rng = {
    seed: seed >>> 0,
    next,
    int(min, max) {
      if (max < min) throw new Error(`int(${String(min)}, ${String(max)}): max < min`);
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(items) {
      if (items.length === 0) throw new Error('pick aus leerer Liste');
      return items[Math.floor(next() * items.length)] as (typeof items)[number];
    },
    weighted(items, weights) {
      if (items.length === 0 || items.length !== weights.length) {
        throw new Error('weighted: Listen leer oder ungleich lang');
      }
      const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
      if (total <= 0) throw new Error('weighted: Gewichtssumme ist 0');
      let r = next() * total;
      for (let i = 0; i < items.length; i++) {
        r -= Math.max(0, weights[i] ?? 0);
        if (r < 0) return items[i] as (typeof items)[number];
      }
      return items[items.length - 1] as (typeof items)[number];
    },
    shuffle(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j] as (typeof copy)[number], copy[i] as (typeof copy)[number]];
      }
      return copy;
    },
    chance(p) {
      return next() < p;
    },
    fork() {
      return createRng(Math.floor(next() * 4294967296));
    },
  };
  return rng;
}

/** Zufälliger Seed für eine neue Session (nicht reproduzierbar, aber gültig). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
