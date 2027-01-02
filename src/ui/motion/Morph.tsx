import { ViewTransition, type ReactNode } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';

/**
 * Ein Teil, das beim Seitenwechsel an seinen Platz auf der neuen Seite fliegt (Kurs öffnen: Titel
 * und Abzeichen, D-133). Nur mit Seitenleiste (Mac, breite Fenster): Am Handy schiebt sich die
 * ganze Seite herein wie in iOS, ein einzeln fliegendes Teil passt nicht dazu (D-181).
 */
export function Morph({ name, children }: { name: string; children: ReactNode }) {
  const wide = useMediaQuery('(min-width: 64rem)');
  if (!wide) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
