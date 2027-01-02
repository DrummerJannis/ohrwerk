import { useLocation, useNavigation } from 'react-router';
import { isNavActive, NAV_ITEMS } from './nav-items';

/**
 * Welcher Bereich der Navigation gewählt ist (`current`, auch für Screenreader) und welcher so
 * aussieht (`shown`). Wartet ein Wechsel noch kurz auf die Daten der neuen Seite (D-189), gleitet
 * die Linse schon beim Antippen zum neuen Tab, wie in iOS; `aria-current` folgt erst der Seite.
 * Führt der Wechsel aus den Bereichen hinaus (etwa in eine Lektion), bleibt alles, wie es ist.
 */
export function useNavSelection(): { current: number; shown: number } {
  const { pathname } = useLocation();
  const target = useNavigation().location?.pathname;
  const current = NAV_ITEMS.findIndex((item) => isNavActive(item, pathname));
  const next = target === undefined ? -1 : NAV_ITEMS.findIndex((item) => isNavActive(item, target));
  return { current, shown: next === -1 ? current : next };
}
