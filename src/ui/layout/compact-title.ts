import { useLayoutEffect, type RefObject } from 'react';
import { PAGE_TITLE_ID } from './PageHeader';

export const COMPACT_TITLE_ID = 'kompakter-titel';

/** Markiert den Zurück-Link einer Seite, den die Leiste oben mitbenutzt (siehe BackLink). */
export const BACK_LINK_ATTR = 'data-back-link';

/** Höhe der Leiste oben samt Statusleiste, 0 wenn es sie nicht gibt (Mac, Lektionen). */
export function compactTitleHeight(): number {
  return document.getElementById(COMPACT_TITLE_ID)?.offsetHeight ?? 0;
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
 * verschwunden ist, mit deren Text und, falls die Seite einen hat, dem Zurück-Link. Läuft im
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
    };
  }, [bar, pathname]);
}
