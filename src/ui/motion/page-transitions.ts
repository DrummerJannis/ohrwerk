import { NavigationType, type DataRouter } from 'react-router';

/** Liegt `to` in der Hierarchie über `from` (z. B. Kurs → alle Kurse)? */
function isAncestor(to: string, from: string): boolean {
  const base = to.endsWith('/') ? to : `${to}/`;
  return to !== from && from.startsWith(base);
}

/**
 * Richtung jedes Seitenwechsels für das CSS der View Transitions (D-133): `data-nav` am
 * Wurzelelement ist `forward` (tiefer hinein oder zur Seite), `back` (Zurück im Verlauf oder
 * eine Ebene hinauf) oder `none` (Weiterleitungen, und wenn der Browser die Zurück-Geste schon
 * selbst animiert hat). Die Übergänge selbst kommen von Reacts `<ViewTransition>` (AppLayout):
 * Der Router schaltet jede Navigation als Transition. Dieser Zuhörer meldet sich vor dem
 * RouterProvider an und setzt das Attribut deshalb, bevor React den Wechsel zeichnet.
 */
export function trackNavigationDirection(router: DataRouter): void {
  const root = document.documentElement;
  let uaAnimated = false;
  let lastPath = router.state.location.pathname;
  window.addEventListener('popstate', (event) => {
    // Hat der Browser den Wechsel schon selbst gezeigt (Wischgeste zurück in Safari)? Ältere
    // Browser kennen die Eigenschaft nicht (undefined): Dann zeigen wir den Übergang.
    uaAnimated = event.hasUAVisualTransition;
  });
  router.subscribe((state) => {
    if (state.navigation.state !== 'idle') return;
    const path = state.location.pathname;
    if (path === lastPath) return;
    if (state.historyAction === NavigationType.Pop) root.dataset.nav = uaAnimated ? 'none' : 'back';
    else if (state.historyAction === NavigationType.Replace) root.dataset.nav = 'none';
    else root.dataset.nav = isAncestor(path, lastPath) ? 'back' : 'forward';
    uaAnimated = false;
    lastPath = path;
  });
}
