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
 * Breite je Zeichen aus `BOLD_CHARS` in tausendstel em: Inter in Fett (700) bei kleiner optischer
 * Größe (14), ohne Laufweite und Unterschneidung gemessen (D-180). SF Pro, die Systemschrift auf
 * iPhone und Mac, ist etwas schmaler; die Schätzung bleibt dort also auf der sicheren Seite. Gegen
 * ganze Wörter geprüft: höchstens 1 % zu breit.
 */
const BOLD_MILLI_EM = [
  581, 631, 589, 631, 596, 398, 632, 623, 271, 271, 581, 271, 913, 623, 614, 631, 631, 408, 561,
  367, 623, 600, 851, 581, 603, 573, 747, 662, 740, 723, 608, 587, 751, 748, 281, 585, 720, 566,
  932, 763, 771, 648, 777, 657, 655, 668, 732, 747, 1038, 739, 731, 665, 581, 614, 623, 747, 771,
  732, 658, 675, 432, 630, 646, 677, 623, 650, 582, 651, 650, 334, 334, 334, 343, 338, 560, 468,
  500, 1000, 311, 339, 510, 541, 532, 377, 377, 389, 672, 679, 334, 1002, 1016, 237,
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
const WEIGHT_FACTOR = { bold: 1, semibold: 0.99, medium: 0.975, normal: 0.965 } as const;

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
