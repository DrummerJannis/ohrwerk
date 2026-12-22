import { MODES, type PlateMode } from './chladni';

function mode(m: number, n: number, sign: 1 | -1): PlateMode {
  const found = MODES.find((x) => x.m === m && x.n === n && x.sign === sign);
  if (!found) throw new Error(`Keine Figur ${String(m)},${String(n)}`);
  return found;
}

/**
 * Figur je Hauptbereich: Jeder Bereich hat sein eigenes Zeichen, groß im Seitenkopf. Reich
 * genug, um in der Größe zu tragen, und untereinander klar verschieden (Rosette, Blüte,
 * Gitter, Rautenkranz).
 */
export const AREA_FIGURES = {
  learn: mode(3, 4, 1),
  practice: mode(2, 5, 1),
  stats: mode(2, 6, 1),
  settings: mode(4, 5, 1),
} as const;

export type Area = keyof typeof AREA_FIGURES;
