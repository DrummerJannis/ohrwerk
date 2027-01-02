/** So lange zieht die Seite nach, wenn ihr Inhalt nachlädt und sie erst danach lang genug ist. */
const FOLLOW_MS = 1500;

let cancel: (() => void) | null = null;

/**
 * Scrollt sofort an `y` (D-181). Ist die Seite dafür noch zu kurz, weil Inhalte nachladen, zieht
 * sie nach, sobald sie wächst: bis die Stelle erreicht ist, höchstens `followMs` lang (sonst
 * 1,5 s; beim Start der App länger, weil dann noch die ganze Seite lädt), und nie gegen den
 * Finger: Wer selbst scrollt, tippt oder eine Taste drückt, hat Vorrang.
 */
export function restoreScroll(y: number, followMs = FOLLOW_MS): void {
  cancel?.();
  cancel = null;
  const apply = () => {
    window.scrollTo({ top: y, behavior: 'instant' });
  };
  apply();
  if (y <= 0 || Math.abs(window.scrollY - y) < 2 || typeof ResizeObserver === 'undefined') return;

  const observer = new ResizeObserver(() => {
    apply();
    if (Math.abs(window.scrollY - y) < 2) stop();
  });
  const timer = window.setTimeout(() => {
    stop();
  }, followMs);
  const interrupt = { passive: true, capture: true } as const;
  function stop() {
    observer.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener('touchstart', stop, interrupt);
    window.removeEventListener('wheel', stop, interrupt);
    window.removeEventListener('keydown', stop, interrupt);
    if (cancel === stop) cancel = null;
  }
  observer.observe(document.body);
  window.addEventListener('touchstart', stop, interrupt);
  window.addEventListener('wheel', stop, interrupt);
  window.addEventListener('keydown', stop, interrupt);
  cancel = stop;
}
