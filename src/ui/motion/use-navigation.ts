import { useCallback, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { NAV_ITEMS } from '../layout/nav-items';
import {
  amendBack,
  areaOf,
  isBackTo,
  lastScrollOf,
  previousEntry,
  stepsBackTo,
  tabMemoryOf,
  type NavState,
} from './navigation';

/** Nur einfache Klicks übernimmt die App; mit Zusatztaste öffnet der Browser den Link wie sonst. */
export function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey
  );
}

function backState(to: string): NavState {
  return { via: 'back', scroll: lastScrollOf(to) };
}

/**
 * Schließen und Beenden auf Konzentrationsseiten (D-181): zurück zu der Seite, von der aus man die
 * Lektion oder Übung geöffnet hat, wie beim Schließen eines Blatts in iOS. Ist das die Seite von
 * `fallback`, bekommt sie dessen Suche mit (etwa die neue Tonart). Kam man von außen (Link, neu
 * geladen), führt es zu `fallback`.
 */
export function useLeaveFocus(fallback: string): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    const before = previousEntry();
    if (before && !before.focus) {
      amendBack(fallback);
      void navigate(-1);
    } else void navigate(fallback, { replace: true });
  }, [navigate, fallback]);
}

/**
 * Zurück-Link über der Überschrift (D-181): Kam man von dort, geht es im Verlauf einen Schritt
 * zurück, an die alte Scrollstelle, wie der Zurück-Knopf in iOS. Sonst ersetzt die übergeordnete
 * Seite die aktuelle, damit Zurück wischen danach nicht wieder hierher führt.
 */
export function useBackLink(to: string): (event: MouseEvent<HTMLAnchorElement>) => void {
  const navigate = useNavigate();
  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      if (isBackTo(to)) {
        amendBack(to);
        void navigate(-1);
      } else void navigate(to, { replace: true, state: backState(to) });
    },
    [navigate, to],
  );
}

/**
 * Tab-Leiste und Seitenleiste wie in iOS (D-181): Ein anderer Tab zeigt, wo man dort zuletzt war,
 * samt Scrollstelle. Der aktive Tab führt noch einmal angetippt zu seiner ersten Seite, und steht
 * man schon dort, scrollt er nach oben.
 */
export function useTabNavigation(): (index: number, event: MouseEvent<HTMLAnchorElement>) => void {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (index: number, event: MouseEvent<HTMLAnchorElement>) => {
      const item = NAV_ITEMS[index];
      if (!item || !isPlainClick(event)) return;
      event.preventDefault();
      if (index !== areaOf(pathname)) {
        const memory = tabMemoryOf(index);
        const state: NavState = { via: 'tab', scroll: memory?.scroll ?? 0 };
        void navigate(memory?.path ?? item.to, { state });
        return;
      }
      if (pathname !== item.to) {
        const steps = stepsBackTo(item.to);
        if (steps > 0) void navigate(-steps);
        else void navigate(item.to, { replace: true, state: backState(item.to) });
        return;
      }
      if (window.scrollY <= 0) return;
      const reduced = document.documentElement.dataset.motion === 'reduced';
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
    },
    [navigate, pathname],
  );
}
