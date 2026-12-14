import type { UIMatch } from 'react-router';

/** Zusatzangaben einer Route für das Layout (über `handle` in der Routendefinition). */
export interface RouteHandle {
  /** Breitere Inhaltsspalte, z. B. für Seiten mit Karten nebeneinander. */
  wide?: boolean;
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null;
}

/** Ob eine der aktiven Routen die breite Inhaltsspalte wünscht. */
export function wantsWideLayout(matches: readonly UIMatch[]): boolean {
  return matches.some((match) => isRouteHandle(match.handle) && match.handle.wide === true);
}
