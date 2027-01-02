import type { UIMatch } from 'react-router';

/** Zusatzangaben einer Route für das Layout (über `handle` in der Routendefinition). */
export interface RouteHandle {
  /** Breitere Inhaltsspalte, z. B. für Seiten mit Karten nebeneinander. */
  wide?: boolean;
  /** Konzentrationsmodus (Lektionen): ohne Navigation, damit nichts ablenkt. */
  focus?: boolean;
  /**
   * Hier darf die installierte App eine neue Version leise übernehmen, sobald man sie verlässt
   * (D-187): Seiten zum Lesen und Auswählen, auf denen beim Neuladen nichts verloren geht. In
   * Lektionen und Übungen, in den Hörtests und beim Bearbeiten wartet die neue Version.
   */
  quiet?: boolean;
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null;
}

/** Ob eine der aktiven Routen die breite Inhaltsspalte wünscht. */
export function wantsWideLayout(matches: readonly UIMatch[]): boolean {
  return matches.some((match) => isRouteHandle(match.handle) && match.handle.wide === true);
}

/** Ob eine der aktiven Routen den Konzentrationsmodus wünscht. */
export function wantsFocusLayout(matches: readonly UIMatch[]): boolean {
  return matches.some((match) => isRouteHandle(match.handle) && match.handle.focus === true);
}

/**
 * Ob die aktive Seite eine neue Version leise übernehmen darf (D-187). Es zählt die Seite selbst,
 * die letzte der aktiven Routen, und nie eine Übung.
 */
export function wantsQuietUpdate(matches: readonly UIMatch[]): boolean {
  const page = matches.at(-1);
  return (
    page !== undefined &&
    isRouteHandle(page.handle) &&
    page.handle.quiet === true &&
    !wantsFocusLayout(matches)
  );
}
