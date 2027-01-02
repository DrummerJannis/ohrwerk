import { activityHeld, voiceHeard } from '@/audio/activity';
import { getEngine } from '@/state/audio-store';

/**
 * Neue Versionen kommen leise (D-187). Eine App aus dem App Store fragt nie „Neu laden?“: Sie
 * aktualisiert sich, während man sie nicht benutzt. So macht es jetzt auch die installierte App.
 * Liegt eine neue Version bereit, übernimmt sie sie, sobald man die App verlässt (Home-Bildschirm,
 * Bildschirm sperren, andere App) und dabei nichts unterbrochen würde. Beim nächsten Öffnen steht
 * man an derselben Stelle wie nach jedem Neustart (D-182), nur eben in der neuen Version.
 *
 * Unterbrochen würde etwas in Lektionen und Übungen, in den Hörtests, beim Bearbeiten, in einem
 * offenen Blatt, beim Tippen in ein Feld und solange etwas klingt oder gesungen wird. Auch eine
 * unterbrochene Lektion, die auf „Weitermachen“ wartet, hält das Update zurück: Die neue Version
 * könnte sie nicht fortsetzen (D-163). Dann wartet die neue Version aufs nächste Verlassen;
 * spätestens der nächste Start der App bringt sie.
 *
 * Im Browser-Tab bleibt der Hinweis „Eine neue Version ist verfügbar“: Dort lädt man selbst neu.
 */

/** Felder, in denen Getipptes beim Neuladen verloren ginge. */
const TEXT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** Steht gerade Getipptes in dem Feld, das den Fokus hat? */
function typing(doc: Document): boolean {
  const element = doc.activeElement;
  if (element instanceof HTMLTextAreaElement) return element.value !== '';
  if (element instanceof HTMLInputElement) {
    return TEXT_TYPES.has(element.type) && element.value !== '';
  }
  return element instanceof HTMLElement && element.isContentEditable;
}

/** Klingt gerade etwas, wird gesungen, oder läuft „Nebenbei hören“ oder die Aufnahme? */
function sounding(): boolean {
  return activityHeld() || voiceHeard() || (getEngine()?.isSounding() ?? false);
}

/**
 * Würde ein Neuladen jetzt nichts unterbrechen? `page`: Die Seite erlaubt es (Route mit `quiet`,
 * siehe `route-handle.ts`).
 */
export function quietMoment(page: boolean, doc: Document = document): boolean {
  return page && doc.querySelector('dialog[open]') === null && !typing(doc) && !sounding();
}

/**
 * Lädt die Prüfung, ob eine unterbrochene Lektion oder ein Tagestraining aufs Weitermachen wartet
 * (D-163). Erst bei Bedarf, denn das Modul bringt alle Übungen mit; meist liegt es schon bereit,
 * weil die App es kurz nach dem Start zum Aufräumen lädt.
 */
export async function loadResumeCheck(): Promise<() => boolean> {
  const { readUnfinished } = await import('@/ui/session/unfinished');
  return () => readUnfinished('lesson') !== null || readUnfinished('daily') !== null;
}

/**
 * Übernimmt die bereitliegende Version, sobald die App in den Hintergrund geht und `quiet()` sagt,
 * dass nichts unterbrochen würde; liegt die App schon im Hintergrund, gleich. Gibt eine Funktion
 * zum Abmelden zurück.
 */
export function applyWhenAway(
  apply: () => void,
  quiet: () => boolean,
  doc: Document = document,
): () => void {
  const check = () => {
    if (doc.visibilityState === 'hidden' && quiet()) apply();
  };
  check();
  doc.addEventListener('visibilitychange', check);
  return () => {
    doc.removeEventListener('visibilitychange', check);
  };
}

/**
 * Die neue Version hat übernommen: neu laden. Die installierte App lädt über ihre Startadresse neu.
 * So öffnet sie wie nach jedem Neustart die gemerkte Seite samt Scrollstelle und der letzten Seite
 * jedes Tabs (D-182). Im Browser-Tab bleibt die Adresse, wie sie ist.
 */
export function reloadIntoUpdate(
  installed: boolean,
  reload: () => void = () => {
    window.location.reload();
  },
): void {
  if (installed && window.location.hash !== '') {
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${search}`);
  }
  reload();
}
