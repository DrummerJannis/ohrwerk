import type { ItemKey } from '@/exercises/types';

export type Similarity = (a: ItemKey, b: ItemKey) => number;

/** Die ähnlichste andere Karte aus `candidates` (bei Gleichstand die erste). */
export function mostSimilar(
  item: ItemKey,
  candidates: readonly ItemKey[],
  similarity: Similarity,
): ItemKey | null {
  let best: ItemKey | null = null;
  let bestScore = -1;
  for (const c of candidates) {
    if (c === item) continue;
    const score = similarity(item, c);
    if (score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Reihenfolge der Hörphase: Neues immer im Wechsel mit dem Ähnlichsten (A, B, A, B).
 * Zwei neue Karten bilden ein Paar; eine einzelne neue Karte bekommt ihren Kontrast
 * aus dem schon Bekannten (`known`).
 */
export function hearingSequence(
  newItems: readonly ItemKey[],
  known: readonly ItemKey[],
  similarity: Similarity,
): ItemKey[] {
  const pairs: [ItemKey, ItemKey | null][] = [];
  const rest = [...newItems];
  for (let a = rest.shift(); a !== undefined; a = rest.shift()) {
    const partner = mostSimilar(a, rest, similarity);
    if (partner !== null && (rest.length % 2 === 1 || similarity(a, partner) >= 0.5)) {
      rest.splice(rest.indexOf(partner), 1);
      pairs.push([a, partner]);
    } else {
      pairs.push([a, mostSimilar(a, [...known, ...newItems], similarity)]);
    }
  }
  return pairs.flatMap(([a, b]) => (b === null ? [a, a] : [a, b, a, b]));
}

/** Karten der Hörphase als Menge (für die Fragen danach: Neues plus Kontraste). */
export function hearingItems(sequence: readonly ItemKey[]): ItemKey[] {
  return [...new Set(sequence)];
}
