/** Höchstens so oft wird beim Zurückkehren nach einer neuen Version gefragt. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Fragt nach einer neuen Version, wenn die App wieder in den Vordergrund kommt.
 *
 * Eine App auf dem Home-Bildschirm wird oft nur aus dem Hintergrund zurückgeholt und nie neu
 * geladen. Der Browser sucht dann kaum nach Updates (er prüft beim Laden von Seiten, und mit
 * Hash-Routen gibt es fast keine). Gibt eine Funktion zum Abmelden zurück.
 */
export function checkForUpdatesOnReturn(
  registration: { update: () => Promise<unknown> },
  now: () => number = Date.now,
): () => void {
  let last = now();
  const check = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    if (now() - last < UPDATE_CHECK_INTERVAL_MS) return;
    last = now();
    // Ohne Netz oder bei einem Serverfehler einfach beim nächsten Mal wieder versuchen.
    registration.update().catch(() => undefined);
  };
  document.addEventListener('visibilitychange', check);
  return () => {
    document.removeEventListener('visibilitychange', check);
  };
}
