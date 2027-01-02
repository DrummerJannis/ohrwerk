import {
  matchRoutes,
  NavigationType,
  parsePath,
  type DataRouter,
  type RouterNavigateOptions,
  type To,
} from 'react-router';
import { isNavActive, NAV_ITEMS } from '../layout/nav-items';
import type { RouteHandle } from '../layout/route-handle';
import { isInstalledApp, saveRelaunch, takeRelaunch } from './relaunch';

/**
 * Art eines Seitenwechsels (D-181), als `data-nav` am Wurzelelement für das CSS der Übergänge:
 * `forward` tiefer hinein (am Handy schiebt sich die neue Seite von rechts herein), `back` zurück,
 * `tab` Wechsel zwischen den Bereichen der Tab-Leiste (nur überblenden, wie in iOS), `up` eine
 * Lektion oder Übung kommt als Blatt von unten, `down` sie geht nach unten weg, `none` ohne
 * Übergang (Weiterleitungen, und wenn der Browser den Wechsel schon selbst gezeigt hat).
 */
export type NavKind = 'forward' | 'back' | 'tab' | 'up' | 'down' | 'none';

/** Zusatz im Zustand einer Adresse: wie ein Wechsel gemeint ist und wohin gescrollt wird. */
export interface NavState {
  via?: 'tab' | 'back' | 'forward';
  scroll?: number;
}

interface Entry {
  pathname: string;
  /** Pfad samt Suche, etwa `/suche?q=quinte`. */
  path: string;
  /** Konzentrationsseite (Lektion, Übung): ohne Navigation, als Blatt über der App. */
  focus: boolean;
  /** Wie die App zu diesem Eintrag kam. */
  kind: NavKind;
  /** Zuletzt gesehene Scrollposition. */
  scroll: number;
  /**
   * Tab-Bereich, zu dessen Stapel die Seite gehört (wie in iOS: nur was man innerhalb des
   * Bereichs geöffnet hat, oder seine erste Seite), sonst -1.
   */
  stack: number;
}

/** Ein Wischen vom Rand oder zur Seite so kurz vor dem Zurück zählt als Geste des Browsers. */
const GESTURE_WINDOW_MS = 1200;
/** So nah am Bildschirmrand beginnt die Zurück-Geste von iOS. */
const EDGE_PX = 24;

let entries = new Map<number, Entry>();
let index = 0;
let lastKey: string | null = null;
let scrollTarget: { key: string; y: number } | null = null;
const tabMemory = new Map<number, { path: string; scroll: number }>();
/** Adresse, die die Seite davor beim nächsten Schritt zurück bekommt (siehe `amendBack`). */
let amend: { pathname: string; path: string } | null = null;
/** Schritt im Verlauf ohne eigenen Übergang (siehe `installNavigation`), bis er angekommen ist. */
let instantPop = false;

function readState(value: unknown): NavState {
  if (typeof value !== 'object' || value === null) return {};
  const { via, scroll } = value as Record<string, unknown>;
  return {
    via: via === 'tab' || via === 'back' || via === 'forward' ? via : undefined,
    scroll: typeof scroll === 'number' && Number.isFinite(scroll) ? scroll : undefined,
  };
}

/** Zustand einer Adresse um `via` ergänzen, ohne anderes (etwa `resume`) zu verlieren. */
export function withVia(state: unknown, via: NavState['via']): Record<string, unknown> {
  const base =
    typeof state === 'object' && state !== null ? (state as Record<string, unknown>) : {};
  return { ...base, via };
}

/** Liegt `to` in der Hierarchie über `from` (z. B. Kurs → alle Kurse)? */
function isAncestor(to: string, from: string): boolean {
  const base = to.endsWith('/') ? to : `${to}/`;
  return to !== from && from.startsWith(base);
}

function hasFocusHandle(matches: readonly { route: { handle?: unknown } }[] | null): boolean {
  return (matches ?? []).some((match) => (match.route.handle as RouteHandle | undefined)?.focus);
}

/** Bereich der Tab-Leiste (Index in NAV_ITEMS) oder -1. */
export function areaOf(pathname: string): number {
  return NAV_ITEMS.findIndex((item) => isNavActive(item, pathname));
}

function stackOf(pathname: string, focus: boolean, from: Entry | undefined, kind: NavKind): number {
  const area = areaOf(pathname);
  if (focus || area < 0) return -1;
  if (pathname === NAV_ITEMS[area]?.to || kind === 'tab' || !from) return area;
  const fromArea = from.focus ? areaOf(from.pathname) : from.stack;
  return fromArea === area ? area : -1;
}

export interface NavKindInput {
  action: NavigationType;
  fromPathname: string;
  fromFocus: boolean;
  toPathname: string;
  toFocus: boolean;
  via: NavState['via'];
  /** Schritte im Verlauf: -1 zurück, +1 vor. */
  delta: number;
  /** Bei Zurück: wie die App zur verlassenen Seite kam; bei Vor: wie zur erreichten. */
  arrived: NavKind | undefined;
  /** Hat der Browser den Wechsel schon selbst gezeigt (Wischgeste)? */
  uaAnimated: boolean;
}

/** Welcher Übergang zu einem Seitenwechsel gehört (reine Regel, ohne Seiteneffekte). */
export function navKind(input: NavKindInput): NavKind {
  const { action, fromFocus, toFocus, via } = input;
  if (action === NavigationType.Pop && input.uaAnimated) return 'none';
  if (fromFocus !== toFocus) return toFocus ? 'up' : 'down';
  if (action === NavigationType.Pop) {
    if (input.arrived === 'tab') return 'tab';
    return input.delta > 0 ? 'forward' : 'back';
  }
  if (via) return via;
  if (action === NavigationType.Replace) return 'none';
  return isAncestor(input.toPathname, input.fromPathname) ? 'back' : 'forward';
}

/**
 * Wohin nach dem Wechsel zu `key` gescrollt wird (einmal abholen): die gemerkte Stelle bei Zurück
 * und beim Wechsel in einen Tab, sonst null (nach oben).
 */
export function takeScrollTarget(key: string): number | null {
  if (scrollTarget?.key !== key) return null;
  const { y } = scrollTarget;
  scrollTarget = null;
  return y;
}

/** Die Seite einen Schritt zurück im Verlauf, falls die App sie kennt. */
export function previousEntry(): { pathname: string; path: string; focus: boolean } | undefined {
  return entries.get(index - 1);
}

/** Letzte Seite und Scrollposition eines Tabs, solange die App offen ist. */
export function tabMemoryOf(area: number): { path: string; scroll: number } | undefined {
  return tabMemory.get(area);
}

/**
 * Wie viele Schritte zurück `path` liegt, wenn alle Seiten dazwischen im selben Tab-Bereich sind
 * (für „Tab noch einmal antippen“: zurück zur ersten Seite des Tabs). 0, wenn es so nicht geht.
 */
export function stepsBackTo(path: string): number {
  const area = areaOf(parsePath(path).pathname ?? path);
  for (let i = index - 1; i >= 0; i--) {
    const entry = entries.get(i);
    if (!entry || entry.focus || areaOf(entry.pathname) !== area) return 0;
    if (entry.path === path) return index - i;
  }
  return 0;
}

/** Zuletzt gesehene Scrollposition einer Seite im bekannten Verlauf (für „zurück zum Anfang“). */
export function lastScrollOf(path: string): number {
  for (let i = index; i >= 0; i--) {
    const entry = entries.get(i);
    if (entry?.path === path) return entry.scroll;
  }
  return 0;
}

function resolveTarget(to: To): { pathname: string; path: string } | null {
  const parsed = typeof to === 'string' ? parsePath(to) : to;
  const pathname = parsed.pathname;
  if (!pathname?.startsWith('/')) return null;
  return { pathname, path: `${pathname}${parsed.search ?? ''}` };
}

/**
 * Führt der Weg zurück zur Seite davor, nur mit anderer Suche (etwa `?tonart=G` nach einer Übung in
 * neuer Tonart)? Dann bekommt sie beim nächsten Schritt zurück diese Adresse: Sie wird beim
 * Ankommen ausgetauscht, bevor der Router sie liest. So bleibt es ein Schritt zurück, mit Übergang
 * und alter Scrollstelle, und im Verlauf steht die Seite nicht doppelt (D-181). Ohne eigene Suche
 * behält die Seite davor ihre.
 */
export function amendBack(to: string): void {
  const target = resolveTarget(to);
  const before = entries.get(index - 1);
  amend =
    target && before?.pathname === target.pathname && target.path !== target.pathname
      ? target
      : null;
}

/** Ob ein Schritt zurück zu `to` führt: dieselbe Seite wie die davor, ohne Konzentrationsseite. */
export function isBackTo(to: string): boolean {
  const target = resolveTarget(to);
  const before = entries.get(index - 1);
  return (
    target !== null && before !== undefined && !before.focus && before.pathname === target.pathname
  );
}

/**
 * Zeigt der Browser den laufenden Seitenwechsel schon selbst (Wischen zurück in Safari, siehe
 * `installNavigation`)? Dann wartet er auf keine Daten (D-189): Sonst stünde nach der Geste kurz
 * noch die alte Seite da.
 */
export function browserShowsNavigation(): boolean {
  return instantPop;
}

/**
 * Verlauf, Übergänge und Scrollpositionen der App (D-181). Legt den Router an (`create`) und hängt
 * sich davor ein, damit es Schritte im Verlauf vor ihm sieht:
 *
 * - `data-nav` am Wurzelelement steht, bevor React den Wechsel zeichnet (siehe `navKind`).
 * - Jede Seite merkt sich ihre Scrollposition; Zurück stellt sie wieder her, jeder Tab merkt sich
 *   seine letzte Seite.
 * - Wer eine Konzentrationsseite verlässt, ersetzt sie im Verlauf: Zurück wischen führt nie in eine
 *   beendete Lektion. Geht der Weg zur Seite davor, geht es im Verlauf einen Schritt zurück.
 * - Schritte im Verlauf (Zurück, Vor) reicht es einen Augenblick später an den Router weiter:
 *   React zeichnet einen Wechsel, der mitten im popstate-Ereignis ankommt, sofort und ohne
 *   Übergang. Sofort und ohne Übergang geht es dagegen, wenn der Browser den Wechsel schon selbst
 *   gezeigt hat (Wischgeste in Safari, auch als installierte App), und bei einer neuen Adresse
 *   von außen (eingetippt, Lesezeichen): Das ist kein Schritt im Verlauf der App.
 * - Als installierte App merkt es sich beim Verlassen Seite, Scrollstelle und Tabs und macht dort
 *   beim nächsten Start weiter, wenn es nicht länger als 30 Minuten her ist (D-182, relaunch.ts).
 */
export function installNavigation(create: () => DataRouter): {
  router: DataRouter;
  uninstall: () => void;
} {
  instantPop = false;
  let gestureAt = Number.NEGATIVE_INFINITY;
  let edge: number | null = null;
  let replaying = false;
  const now = () => performance.now();
  const onPopState = (event: PopStateEvent) => {
    if (replaying) return;
    const wanted = amend;
    amend = null;
    if (wanted && parsePath(window.location.hash.slice(1) || '/').pathname === wanted.pathname) {
      window.history.replaceState(window.history.state, '', `#${wanted.path}`);
    }
    const traversal = typeof (window.history.state as { idx?: unknown } | null)?.idx === 'number';
    instantPop = event.hasUAVisualTransition || now() - gestureAt < GESTURE_WINDOW_MS || !traversal;
    if (instantPop) return;
    event.stopImmediatePropagation();
    window.setTimeout(() => {
      replaying = true;
      try {
        window.dispatchEvent(
          new PopStateEvent('popstate', { state: window.history.state as unknown }),
        );
      } finally {
        replaying = false;
      }
    }, 0);
  };
  // Vor dem Router angemeldet und in der Einfangphase, damit es sicher zuerst dran ist.
  window.addEventListener('popstate', onPopState, { capture: true });
  // Neustart der installierten App: die gemerkte Seite in die Adresse, bevor der Router sie liest.
  const installed = isInstalledApp();
  const relaunch = installed ? takeRelaunch() : null;
  const router = create();

  const root = document.documentElement;
  const start = router.state.location;
  entries = new Map();
  index = historyIndex(0);
  lastKey = start.key;
  scrollTarget = null;
  tabMemory.clear();
  const startFocus = hasFocusHandle(router.state.matches);
  const startPath = `${start.pathname}${start.search}`;
  // Nach dem Neustart: die Scrollstelle der gemerkten Seite (holt AppLayout beim ersten Zeichnen
  // ab) und die letzte Seite jedes Tabs.
  const resumed = relaunch?.path === startPath && !startFocus ? relaunch.scroll : 0;
  entries.set(index, {
    pathname: start.pathname,
    path: startPath,
    focus: startFocus,
    kind: 'none',
    scroll: resumed || window.scrollY,
    stack: stackOf(start.pathname, startFocus, undefined, 'none'),
  });
  for (const [area, place] of relaunch?.tabs ?? []) tabMemory.set(area, place);
  if (resumed > 0) scrollTarget = { key: start.key, y: resumed };
  // Die App stellt selbst wieder her; der Browser würde sonst gegen die eigene Stelle arbeiten.
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

  const onTouchStart = (event: TouchEvent) => {
    const x = event.touches[0]?.clientX;
    edge = x !== undefined && (x < EDGE_PX || x > window.innerWidth - EDGE_PX) ? x : null;
  };
  const onTouchMove = (event: TouchEvent) => {
    const x = event.touches[0]?.clientX;
    if (edge !== null && x !== undefined && Math.abs(x - edge) > 10) gestureAt = now();
  };
  const onTouchCancel = () => {
    if (edge !== null) gestureAt = now();
    edge = null;
  };
  const onWheel = (event: WheelEvent) => {
    if (Math.abs(event.deltaX) > 4 && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      gestureAt = now();
    }
  };
  const remember = (entry: Entry) => {
    if (entry.stack >= 0) tabMemory.set(entry.stack, { path: entry.path, scroll: entry.scroll });
  };
  const onScroll = () => {
    const entry = entries.get(index);
    if (!entry) return;
    entry.scroll = window.scrollY;
    remember(entry);
  };
  // Beim Verlassen der installierten App (in den Hintergrund, geschlossen): Stelle merken.
  const save = () => {
    const here = entries.get(index);
    const open = here && !here.focus ? here : null;
    if (open) open.scroll = window.scrollY;
    saveRelaunch({
      path: open?.path ?? null,
      scroll: open ? Math.max(0, Math.round(open.scroll)) : 0,
      tabs: [...tabMemory],
    });
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') save();
  };
  if (installed) {
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
  }
  const passive = { passive: true, capture: true } as const;
  window.addEventListener('touchstart', onTouchStart, passive);
  window.addEventListener('touchmove', onTouchMove, passive);
  window.addEventListener('touchcancel', onTouchCancel, passive);
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  const unsubscribe = router.subscribe((state) => {
    if (state.navigation.state !== 'idle') return;
    const location = state.location;
    if (location.key === lastKey) return;
    lastKey = location.key;
    const action = state.historyAction;
    const from = entries.get(index);
    if (from) {
      from.scroll = window.scrollY;
      remember(from);
    }
    // Für den Grund der alten Seite im Übergang: Das Sandkorn bleibt, wo es auf dem Schirm war.
    root.style.setProperty('--nav-old-y', `${String(window.scrollY)}px`);
    // Eine neue Adresse von außen (eingetippt) kommt als Schritt im Verlauf, ohne Platz darin:
    // Für die Buchführung zählt sie wie ein neuer Eintrag.
    const fresh =
      action === NavigationType.Pop &&
      typeof (window.history.state as { idx?: unknown } | null)?.idx !== 'number';
    const guess =
      action === NavigationType.Push || fresh
        ? index + 1
        : action === NavigationType.Replace
          ? index
          : index - 1;
    const next = fresh ? guess : historyIndex(guess);
    const delta = next - index;
    const toFocus = hasFocusHandle(state.matches);
    const navState = readState(location.state);
    const known = action === NavigationType.Pop && !fresh ? entries.get(next) : undefined;
    const kind = navKind({
      action,
      fromPathname: from?.pathname ?? '',
      fromFocus: from?.focus ?? false,
      toPathname: location.pathname,
      toFocus,
      via: navState.via,
      delta,
      arrived: delta > 0 ? known?.kind : from?.kind,
      uaAnimated: instantPop,
    });
    root.dataset.nav = kind;
    instantPop = false;

    const samePage = from?.pathname === location.pathname;
    const scroll =
      action === NavigationType.Pop
        ? (known?.scroll ?? 0)
        : (navState.scroll ?? (action === NavigationType.Replace && samePage ? window.scrollY : 0));
    if (action === NavigationType.Push || fresh) {
      for (const i of [...entries.keys()]) if (i >= next) entries.delete(i);
    }
    const entry: Entry = {
      pathname: location.pathname,
      path: `${location.pathname}${location.search}`,
      focus: toFocus,
      kind: known?.kind ?? kind,
      scroll,
      stack:
        known?.pathname === location.pathname
          ? known.stack
          : stackOf(location.pathname, toFocus, from, kind),
    };
    entries.set(next, entry);
    index = next;
    remember(entry);
    scrollTarget = scroll > 0 ? { key: location.key, y: scroll } : null;
  });

  // Konzentrationsseiten verlassen: ersetzen statt stapeln, zur Seite davor einen Schritt zurück.
  const navigate = router.navigate.bind(router) as (
    to: To | number | null,
    opts?: RouterNavigateOptions,
  ) => Promise<void>;
  // Ein Schritt zurück, der erst fertig meldet, wenn die Seite gewechselt hat (wie ein Push): Wer
  // danach Daten löscht, tut das nicht mehr unter der offenen Seite.
  const back = () =>
    new Promise<void>((resolve) => {
      const before = router.state.location.key;
      const stop = router.subscribe((state) => {
        if (state.navigation.state === 'idle' && state.location.key !== before) finish();
      });
      const timer = window.setTimeout(finish, 3000);
      function finish() {
        window.clearTimeout(timer);
        stop();
        amend = null;
        resolve();
      }
      void navigate(-1);
    });
  const guarded = (to: To | number | null, opts?: RouterNavigateOptions): Promise<void> => {
    if (typeof to === 'number' || to === null || opts?.replace) return navigate(to, opts);
    const here = entries.get(index);
    const target = resolveTarget(to);
    if (!here?.focus || !target) return navigate(to, opts);
    const targetFocus = hasFocusHandle(matchRoutes(router.routes, target.pathname));
    if (!targetFocus && isBackTo(target.path)) {
      amendBack(target.path);
      return back();
    }
    return navigate(to, {
      ...opts,
      replace: true,
      state: targetFocus ? withVia(opts?.state, 'forward') : opts?.state,
    });
  };
  router.navigate = guarded;

  const uninstall = () => {
    unsubscribe();
    router.navigate = navigate;
    window.removeEventListener('touchstart', onTouchStart, passive);
    window.removeEventListener('touchmove', onTouchMove, passive);
    window.removeEventListener('touchcancel', onTouchCancel, passive);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('popstate', onPopState, { capture: true });
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', save);
  };
  return { router, uninstall };
}

/** Index des aktuellen Eintrags im Browserverlauf (vom Hash-Router in `history.state` gelegt). */
function historyIndex(fallback: number): number {
  const state = window.history.state as { idx?: unknown } | null;
  return typeof state?.idx === 'number' ? state.idx : fallback;
}
