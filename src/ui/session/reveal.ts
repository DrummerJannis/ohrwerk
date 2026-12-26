/** Abstand zwischen der Antwort und einer festen Leiste unten am Handy (px). */
export const REVEAL_GAP = 12;
/** Luft unter dem Kopf, der beim Scrollen oben stehen bleibt (px). */
export const HEAD_GAP = 8;

export interface RevealInput {
  /** Unterkante des Bereichs, der ganz zu sehen sein soll (Abstand zum oberen Bildrand). */
  bottom: number;
  /** Sichtbare Höhe des Fensters. */
  viewport: number;
  /** Höhe der festen Leiste oder des Blatts unten. */
  cover: number;
  /** Oberkante, die im Bild bleiben muss (Abstand zum oberen Bildrand). */
  keepTop: number;
  /** So viel Platz bleibt über dieser Oberkante. */
  margin: number;
}

/**
 * Wie weit die Seite nach unten rollen soll, damit ein Bereich ganz über einer festen Leiste
 * steht (D-134, D-161): so weit wie nötig, aber nie so weit, dass `keepTop` näher als `margin`
 * an den oberen Rand rückt. Nie nach oben: Steht schon alles im Bild, bleibt die Seite still.
 */
export function revealBy({ bottom, viewport, cover, keepTop, margin }: RevealInput): number {
  const hidden = bottom - (viewport - cover) + REVEAL_GAP;
  const room = keepTop - margin;
  return Math.max(0, Math.min(hidden, room));
}

/**
 * Unterkante des Kopfs, der auf Fokus-Seiten beim Scrollen oben stehen bleibt (`FocusHeader`):
 * Was die Seite ins Bild rollt, darf nicht darunter verschwinden. Ohne solchen Kopf 0.
 */
export function stickyHeadBottom(): number {
  const head = document.querySelector<HTMLElement>('[data-focus-header]');
  if (!head || getComputedStyle(head).position !== 'sticky') return 0;
  return Math.max(0, head.getBoundingClientRect().bottom);
}
