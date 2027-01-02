import { useLayoutEffect, type RefObject } from 'react';
import { PAGE_TITLE_ID } from './PageHeader';

export const COMPACT_TITLE_ID = 'kompakter-titel';

/** Markiert den Zurück-Link einer Seite, den die Leiste oben mitbenutzt (siehe BackLink). */
export const BACK_LINK_ATTR = 'data-back-link';

/** Höhe der Leiste oben samt Statusleiste, 0 wenn es sie nicht gibt (Mac, Lektionen). */
export function compactTitleHeight(): number {
  return document.getElementById(COMPACT_TITLE_ID)?.offsetHeight ?? 0;
}

/** Um so viel wächst die große Überschrift höchstens, wenn man die Seite oben weiterzieht. */
export const TITLE_STRETCH_MAX = 0.1;

/**
 * Größe der großen Überschrift, wenn die Seite `pull` Pixel über den oberen Rand gezogen ist
 * (iOS federt dort nach, `scrollY` wird negativ): Sie wächst wie in den Apps von Apple ein wenig
 * mit, erst deutlich, dann immer zögerlicher, nie über 110 %.
 */
export function titleStretch(pull: number): number {
  if (!(pull > 0)) return 1;
  return 1 + TITLE_STRETCH_MAX * (1 - Math.exp(-pull / 160));
}

/**
 * Setzt die Größe der Überschrift beim Nachziehen (D-182). Nur wo es die Leiste oben gibt (Handy,
 * Tablet) und ohne reduzierte Bewegung; sonst bleibt sie, wie sie ist.
 */
export function stretchTitle(heading: HTMLElement, pull: number, enabled: boolean): void {
  const scale = enabled ? titleStretch(pull) : 1;
  if (scale > 1.001) heading.style.scale = scale.toFixed(4);
  else heading.style.removeProperty('scale');
}

/**
 * Der Zurück-Link bekommt den Platz links neben dem mittig stehenden Titel. Reicht er nicht für
 * ein Wort, bleibt wie in iOS nur der Winkel.
 */
function fitBack(bar: HTMLElement, label: HTMLElement, button: HTMLElement, text: HTMLElement) {
  const title = Math.min(label.scrollWidth, label.clientWidth || label.scrollWidth);
  const side = (bar.clientWidth - title) / 2;
  const room = side - button.offsetLeft - 8;
  button.style.maxWidth = `${String(Math.max(0, room))}px`;
  text.hidden = room < 96;
}

/**
 * Hält die Leiste oben im Stand der Seite: sichtbar, sobald die große Überschrift unter ihr
 * verschwunden ist, mit deren Text und, falls die Seite einen hat, dem Zurück-Link. Zieht man die
 * Seite oben weiter, wächst die große Überschrift mit (D-182). Läuft im
 * AppLayout nach dem Wiederherstellen der Scrollstelle, damit schon das erste Bild einer Seite
 * stimmt (auch im Seitenwechsel). Solange die Leiste da ist, hält die Seite oben Platz frei, damit
 * die Tastatur nichts unter ihr fokussiert (WCAG 2.4.11).
 */
export function useCompactTitle(bar: RefObject<HTMLElement | null>, pathname: string): void {
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const root = document.documentElement;
    const label = el.querySelector<HTMLElement>('[data-compact-label]');
    const backButton = el.querySelector<HTMLElement>('[data-compact-back]');
    const backLabel = el.querySelector<HTMLElement>('[data-compact-back-label]');
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = el.offsetHeight;
      const heading = document.getElementById(PAGE_TITLE_ID);
      const back = document.querySelector<HTMLElement>(`[${BACK_LINK_ATTR}]`);
      const collapsed =
        height > 0 && heading !== null && heading.getBoundingClientRect().bottom <= height;
      el.toggleAttribute('data-collapsed', collapsed);
      el.toggleAttribute('data-back', back !== null);
      if (label) label.textContent = heading?.textContent ?? '';
      if (backLabel) backLabel.textContent = back?.textContent ?? '';
      if (label && backButton && backLabel && back) fitBack(el, label, backButton, backLabel);
      if (height > 0) root.style.setProperty('--compact-title-h', `${String(height + 8)}px`);
      else root.style.removeProperty('--compact-title-h');
      if (heading) {
        stretchTitle(heading, -window.scrollY, height > 0 && root.dataset.motion !== 'reduced');
      }
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Lädt die Seite nach und wird länger oder kürzer, ohne dass jemand scrollt.
    const main = document.querySelector('main');
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (main) observer?.observe(main);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      root.style.removeProperty('--compact-title-h');
      document.getElementById(PAGE_TITLE_ID)?.style.removeProperty('scale');
    };
  }, [bar, pathname]);
}
