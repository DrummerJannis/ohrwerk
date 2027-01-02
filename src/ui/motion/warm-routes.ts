import type { DataRouter } from 'react-router';

type Routes = DataRouter['routes'];
type Route = Routes[number];

/**
 * Seiten, die man von fast jeder Stelle mit einem Tipp erreicht: die Tabs, Kurs, Lektion,
 * Tagestraining, Lernheft und Suche. Sie laden vorab, sobald die App ruht (D-181). Der erste Tipp
 * wartet dann nicht auf das Nachladen, der Übergang beginnt sofort, wie bei einer App, die schon
 * alles dabeihat. Die Startseite (Index) kommt immer zuerst.
 */
export const WARM_PATHS: readonly string[] = [
  'lernen',
  'ueben',
  'statistik',
  'einstellungen',
  'lernen/:courseId',
  'lernen/:courseId/:unitSlug/:lessonId',
  'training',
  'lernen/:courseId/:unitSlug',
  'suche',
  'ueben/lieder',
];

/** Die Routen zu den Pfaden, in deren Reihenfolge; nur solche, die noch nachzuladen sind. */
export function warmTargets(routes: Routes, paths: readonly string[]): Route[] {
  const byPath = new Map<string, Route>();
  const visit = (list: Routes) => {
    for (const route of list) {
      const key = route.index ? '' : route.path;
      if (key !== undefined && typeof route.lazy === 'function' && !byPath.has(key)) {
        byPath.set(key, route);
      }
      if (route.children) visit(route.children);
    }
  };
  visit(routes);
  return ['', ...paths].flatMap((path) => {
    const route = byPath.get(path);
    return route ? [route] : [];
  });
}

/** Nächster ruhiger Moment: `requestIdleCallback`, wo es ihn gibt, sonst ein kurzer Aufschub. */
function whenIdle(run: () => void): void {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2000 });
  } else {
    window.setTimeout(run, 200);
  }
}

/**
 * Lädt die Seiten nacheinander vor, immer eine je ruhigem Moment, damit nichts ruckelt. Der Router
 * lädt beim Wechsel dieselbe Datei und bekommt sie dann sofort. Fehler (etwa keine Verbindung und
 * noch nichts im Speicher) bleiben still: Dann lädt die Seite eben erst beim Tipp. Gibt eine
 * Funktion zum Abbrechen zurück.
 */
export function warmRoutes(
  routes: Routes,
  paths: readonly string[] = WARM_PATHS,
  schedule: (run: () => void) => void = whenIdle,
): () => void {
  const queue = warmTargets(routes, paths);
  let stopped = false;
  const next = () => {
    if (stopped) return;
    const route = queue.shift();
    if (!route) return;
    // Schon geladen (der Router hat die Seite inzwischen selbst gebraucht): weiter zur nächsten.
    if (typeof route.lazy !== 'function') {
      schedule(next);
      return;
    }
    Promise.resolve(route.lazy())
      .catch(() => undefined)
      .finally(() => {
        schedule(next);
      });
  };
  schedule(next);
  return () => {
    stopped = true;
  };
}
