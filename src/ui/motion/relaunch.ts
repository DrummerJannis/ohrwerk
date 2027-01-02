/**
 * Weitermachen nach dem Neustart (D-182). iOS beendet eine installierte Web-App im Hintergrund oft
 * schon nach wenigen Minuten, etwa wenn man kurz eine Nachricht beantwortet. Beim nächsten Öffnen
 * startet sie dann wieder auf der Startseite; eine App von Apple kommt dorthin zurück, wo man war.
 * Darum merkt sich die installierte App beim Verlassen die Seite, ihre Scrollstelle und die letzte
 * Seite jedes Tabs, und öffnet sie beim nächsten Start wieder, wenn seitdem höchstens 30 Minuten
 * vergangen sind. Nach einer längeren Pause beginnt sie wie gewohnt auf der Startseite.
 *
 * Lektionen und Übungen öffnet sie nicht von selbst wieder: Für sie gibt es auf der Startseite die
 * Karte „Weitermachen, wo du warst“. Im Browser-Tab braucht es das alles nicht, dort lädt Safari
 * dieselbe Adresse neu.
 */

export const RELAUNCH_KEY = 'ohrwerk.relaunch';
export const RELAUNCH_MAX_AGE_MS = 30 * 60 * 1000;
/** Beim Start lädt die ganze Seite erst: So lange darf das Scrollen an die Stelle nachziehen. */
export const RELAUNCH_FOLLOW_MS = 5000;
/** Geht die Uhr ein wenig nach (Zeitzone, Abgleich), zählt die Stelle trotzdem noch. */
const CLOCK_SLACK_MS = 60 * 1000;

export interface TabPlace {
  path: string;
  scroll: number;
}

export interface RelaunchPlace {
  /** Seite samt Suche, etwa `/lernen/intervals`; null, wenn eine Lektion oder Übung offen war. */
  path: string | null;
  scroll: number;
  /** Letzte Seite je Tab-Bereich (Index in NAV_ITEMS). */
  tabs: [number, TabPlace][];
  /** Wann die App verlassen wurde (ms seit 1970). */
  at: number;
}

function isPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('#') &&
    value.length <= 512
  );
}

function scrollOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null;
}

function tabOf(value: unknown): [number, TabPlace] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [area, place] = value as [unknown, unknown];
  if (typeof area !== 'number' || !Number.isInteger(area) || area < 0 || area > 16) return null;
  if (typeof place !== 'object' || place === null) return null;
  const { path, scroll } = place as Record<string, unknown>;
  const y = scrollOf(scroll);
  return isPath(path) && y !== null ? [area, { path, scroll: y }] : null;
}

/** Liest die gemerkte Stelle; null, wenn sie fehlt, kaputt oder älter als 30 Minuten ist. */
export function parseRelaunch(raw: string | null, now: number): RelaunchPlace | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const { path, scroll, tabs, at } = value as Record<string, unknown>;
  if (typeof at !== 'number' || !Number.isFinite(at)) return null;
  const age = now - at;
  if (age < -CLOCK_SLACK_MS || age > RELAUNCH_MAX_AGE_MS) return null;
  const y = scrollOf(scroll);
  if ((path !== null && !isPath(path)) || y === null || !Array.isArray(tabs)) return null;
  const places = tabs.map(tabOf).filter((tab): tab is [number, TabPlace] => tab !== null);
  return { path, scroll: path === null ? 0 : y, tabs: places, at };
}

/** Die Startadresse der installierten App: ohne Seite im Hash. */
export function isLaunchHash(hash: string): boolean {
  return hash === '' || hash === '#' || hash === '#/';
}

/** Läuft Ohrwerk als installierte App (vom Home-Bildschirm oder aus dem Dock)? */
export function isInstalledApp(): boolean {
  const standalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return standalone || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Beim Start der installierten App, noch bevor der Router die Adresse liest: Steht die App auf
 * ihrer Startadresse und wurde sie vor höchstens 30 Minuten verlassen, kommt die gemerkte Seite
 * in die Adresse. Gibt die gemerkte Stelle zurück (auch für die Tabs), sonst null.
 */
export function takeRelaunch(now = Date.now()): RelaunchPlace | null {
  if (!isInstalledApp() || !isLaunchHash(window.location.hash)) return null;
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(RELAUNCH_KEY) ?? null;
  } catch {
    return null;
  }
  const place = parseRelaunch(raw, now);
  if (place?.path && place.path !== '/') {
    window.history.replaceState(window.history.state, '', `#${place.path}`);
  }
  return place;
}

/** Merkt sich die Stelle beim Verlassen der App. Fehler (voller Speicher) sind egal. */
export function saveRelaunch(place: Omit<RelaunchPlace, 'at'>, now = Date.now()): void {
  try {
    storage()?.setItem(RELAUNCH_KEY, JSON.stringify({ ...place, at: now }));
  } catch {
    // Dann beginnt der nächste Start eben auf der Startseite.
  }
}
