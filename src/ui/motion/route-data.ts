import { prime, type PrimedQuery } from '@/data/primed';
import { browserShowsNavigation } from './navigation';

export type RouteParams = Readonly<Record<string, string | undefined>>;

/**
 * Loader einer Route (D-189): Vor dem Seitenwechsel holt er, was die neue Seite zuerst zeigt, und
 * wartet darauf höchstens kurz (`PRIME_WAIT_MS`). So bleibt die alte Seite einen Augenblick
 * länger stehen, und die neue kommt fertig herein, statt erst leer. Beim Öffnen der App steht
 * „Lädt …“ wie bisher, bis die Seite geladen ist, nun samt ihren Daten. Ein Wechsel, den der
 * Browser schon selbst gezeigt hat (Wischen zurück), wartet auf nichts. Fehler bleiben still: Die
 * Seite lädt dann wie bisher selbst.
 *
 * `queries` bekommt die Adresse der neuen Seite (Pfad samt `?…`), etwa für den Reiter der
 * Statistik, und die Teile des Pfads (`:id`).
 */
export function routeLoader(
  queries: (url: URL, params: RouteParams) => readonly PrimedQuery<unknown>[],
): (args: { request: Request; params: RouteParams }) => Promise<null> {
  return async ({ request, params }) => {
    if (browserShowsNavigation()) return null;
    try {
      await prime(queries(new URL(request.url), params));
    } catch {
      // Die Seite lädt dann selbst.
    }
    return null;
  };
}
