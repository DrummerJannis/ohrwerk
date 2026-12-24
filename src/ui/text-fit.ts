/**
 * Länge des längsten Worts (in Zeichen). Ein geschütztes Leerzeichen trennt keine Wörter:
 * „Üben\u00a02“ bricht nie um und zählt als ein Wort.
 */
export function longestWord(text: string): number {
  return Math.max(0, ...text.split(/[^\S\u00a0]+/).map((word) => word.length));
}

/**
 * Mindestbreite für einen Titel in einer Zeile mit Knöpfen daneben: so breit wie sein längstes
 * Wort. Als `flex-basis` in einer umbrechenden Zeile rutschen die Knöpfe darunter, sobald der
 * Titel sonst mitten im Wort brechen müsste. `ch` wächst mit der Textgröße mit.
 */
export function wordBasis(text: string): string {
  return `${String(longestWord(text) + 1)}ch`;
}
