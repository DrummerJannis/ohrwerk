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

/** Zeichen, deren Breite in der App-Schrift bekannt ist (dazu das geschützte Leerzeichen). */
const BOLD_CHARS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZäöüÄÖÜß0123456789.,:;!?-–—’'„“”()/&+·…%\u00a0";

/**
 * Breite je Zeichen aus `BOLD_CHARS` in tausendstel em: Schibsted Grotesk in Fett (700), ohne
 * Laufweite und Unterschneidung gemessen. Halbfett und Normal sind etwas schmaler, die Schätzung
 * bleibt dort also auf der sicheren Seite. Gegen ganze Wörter geprüft: höchstens 1,5 % zu breit.
 */
const BOLD_MILLI_EM = [
  596, 628, 583, 627, 597, 370, 579, 604, 284, 303, 607, 298, 913, 617, 611, 628, 628, 458, 544,
  380, 617, 605, 880, 606, 609, 542, 738, 679, 717, 736, 605, 584, 730, 753, 426, 589, 726, 579,
  936, 768, 768, 672, 768, 689, 648, 689, 718, 714, 1008, 735, 659, 634, 596, 611, 617, 738, 768,
  718, 635, 632, 404, 597, 603, 627, 616, 616, 568, 612, 617, 304, 292, 304, 296, 281, 564, 463,
  500, 1000, 292, 221, 533, 533, 533, 348, 348, 480, 695, 635, 304, 824, 911, 250,
];

const BOLD_EM = new Map(
  Array.from(BOLD_CHARS, (char, i): [string, number] => [char, (BOLD_MILLI_EM[i] ?? 0) / 1000]),
);

/** Unbekannte Zeichen zählen breit, damit die Schätzung nie zu knapp wird. */
const UNKNOWN_EM = 0.8;

/** Breite eines Worts in em, fett gesetzt; `tracking` ist die Laufweite je Zeichen in em. */
export function wordEm(word: string, tracking = 0): number {
  let em = 0;
  for (const char of word) em += (BOLD_EM.get(char) ?? UNKNOWN_EM) + tracking;
  return em;
}

/**
 * Breite des breitesten Stücks, das nicht umbrechen kann, in em. Getrennt wird an Leerzeichen
 * (nicht am geschützten) und nach einem Bindestrich, wie es der Browser auch tut.
 */
export function widestWordEm(text: string, tracking = 0): number {
  // Ohne Lookbehind, damit es auch in älteren Safari-Versionen läuft.
  const pieces = text
    .split(/[^\S\u00a0]+/)
    .flatMap((word) => word.replace(/-(?=\p{L})/gu, '-\n').split('\n'));
  return Math.max(0, ...pieces.map((piece) => wordEm(piece, tracking)));
}

/** Etwas Luft gegen Rundung und eine Ersatzschrift, solange die eigene noch lädt. */
const FIT_AIR = 1.03;

/** Wie viel schmaler leichtere Schnitte sind als Fett (gemessen, aufgerundet). */
const WEIGHT_FACTOR = { bold: 1, semibold: 0.98, medium: 0.97, normal: 0.96 } as const;

export interface FitOptions {
  /** Laufweite je Zeichen in em (etwa -0.025 für `tracking-[-0.025em]`). */
  tracking?: number;
  /** Platz in derselben Zeile, den etwas anderes braucht (etwa ein Knopf daneben), als CSS-Länge. */
  room?: string;
  /** Anteil des Containers in Prozent, der dem Text gehört (etwa 20 für eine von fünf Spalten). */
  share?: number;
  weight?: keyof typeof WEIGHT_FACTOR;
}

/**
 * Größte Schriftgröße, bei der das breiteste Wort von `text` noch in eine Zeile seines Containers
 * (`@container`) passt, als CSS-Ausdruck. Gedacht als Obergrenze in `min()`: Auf breiten
 * Bildschirmen bleibt die gewohnte Größe, erst bei großer Schrift auf schmalen Handys wird es
 * kleiner, statt mitten im Wort zu brechen.
 */
export function fitFont(
  text: string,
  { tracking = 0, room = '0px', share = 100, weight = 'bold' }: FitOptions = {},
): string {
  const em = fitEm(text, { tracking, weight });
  return `calc((${String(Number(share.toFixed(3)))}cqi - ${room}) / ${em.toFixed(3)})`;
}

/**
 * Wie viele em das breiteste Wort von `text` mit etwas Luft braucht (mindestens 1 em): die Zahl
 * hinter `fitFont`, für Rechnungen im Code (etwa wie viele Knöpfe nebeneinander passen).
 */
export function fitEm(
  text: string,
  { tracking = 0, weight = 'bold' }: Pick<FitOptions, 'tracking' | 'weight'> = {},
): number {
  return Math.max(1, widestWordEm(text, tracking) * WEIGHT_FACTOR[weight]) * FIT_AIR;
}
