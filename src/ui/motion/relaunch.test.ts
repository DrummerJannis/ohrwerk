import { createHashRouter, type DataRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installNavigation, tabMemoryOf, takeScrollTarget } from './navigation';
import { isLaunchHash, parseRelaunch, RELAUNCH_KEY, RELAUNCH_MAX_AGE_MS } from './relaunch';

const NOW = 1_800_000_000_000;

/** Gespeicherte Stelle; absichtlich ohne festen Typ, damit auch Kaputtes prüfbar ist. */
function raw(place: Record<string, unknown>): string {
  return JSON.stringify({ path: '/lernen', scroll: 0, tabs: [], at: NOW, ...place });
}

describe('parseRelaunch', () => {
  it('liest Seite, Scrollstelle und Tabs', () => {
    const place = parseRelaunch(
      raw({ path: '/suche?q=quinte', scroll: 412.6, tabs: [[1, { path: '/lernen', scroll: 80 }]] }),
      NOW + 60_000,
    );
    expect(place).toEqual({
      path: '/suche?q=quinte',
      scroll: 413,
      tabs: [[1, { path: '/lernen', scroll: 80 }]],
      at: NOW,
    });
  });

  it('gilt höchstens 30 Minuten, auch wenn die Uhr ein wenig nachgeht', () => {
    expect(parseRelaunch(raw({}), NOW + RELAUNCH_MAX_AGE_MS)).not.toBeNull();
    expect(parseRelaunch(raw({}), NOW + RELAUNCH_MAX_AGE_MS + 1)).toBeNull();
    expect(parseRelaunch(raw({}), NOW - 30_000)).not.toBeNull();
    expect(parseRelaunch(raw({}), NOW - 10 * 60_000)).toBeNull();
  });

  it('nimmt nur Pfade der App und verwirft Kaputtes', () => {
    expect(parseRelaunch(null, NOW)).toBeNull();
    expect(parseRelaunch('{kaputt', NOW)).toBeNull();
    expect(parseRelaunch('"text"', NOW)).toBeNull();
    for (const path of ['//evil.example', 'https://evil.example', 'lernen', '/a#b', 7]) {
      expect(parseRelaunch(raw({ path }), NOW)).toBeNull();
    }
    expect(parseRelaunch(raw({ scroll: -4 }), NOW)).toBeNull();
    expect(parseRelaunch(raw({ tabs: 'x' }), NOW)).toBeNull();
    expect(parseRelaunch(raw({ at: 'gestern' }), NOW)).toBeNull();
    // Kaputte Tabs fallen einzeln weg.
    const place = parseRelaunch(
      raw({ tabs: [[1, { path: '/lernen', scroll: 5 }], [2.5, {}], ['x'], [3, { path: '//x' }]] }),
      NOW,
    );
    expect(place?.tabs).toEqual([[1, { path: '/lernen', scroll: 5 }]]);
  });

  it('war eine Lektion offen, gibt es keine Seite und keine Scrollstelle', () => {
    expect(parseRelaunch(raw({ path: null, scroll: 300 }), NOW)).toMatchObject({
      path: null,
      scroll: 0,
    });
  });
});

describe('isLaunchHash', () => {
  it('erkennt die Startadresse ohne Seite', () => {
    expect(isLaunchHash('')).toBe(true);
    expect(isLaunchHash('#')).toBe(true);
    expect(isLaunchHash('#/')).toBe(true);
    expect(isLaunchHash('#/lernen')).toBe(false);
  });
});

/** Die Routen wie in der App: Lektionen und Übungen sind Konzentrationsseiten. */
function routes() {
  const page = { Component: () => null };
  const focus = { ...page, handle: { focus: true } };
  return [
    {
      path: '/',
      children: [
        { index: true, ...page },
        { path: 'lernen', ...page },
        { path: 'lernen/:courseId', ...page },
        { path: 'lernen/:courseId/:unitSlug/:lessonId', ...focus },
        { path: 'statistik', ...page },
        { path: 'suche', ...page },
      ],
    },
  ];
}

describe('Neustart der installierten App', () => {
  let router: DataRouter | null = null;
  let uninstall: (() => void) | null = null;
  let scrollY = 0;
  let installed = true;

  const install = () => {
    ({ router, uninstall } = installNavigation(() => createHashRouter(routes())));
    return router;
  };
  const stored = () => JSON.parse(localStorage.getItem(RELAUNCH_KEY) ?? 'null') as unknown;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.history.replaceState(null, '', '/');
    scrollY = 0;
    installed = true;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: installed && query === '(display-mode: standalone)',
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
  });

  afterEach(() => {
    uninstall?.();
    router?.dispose();
    router = null;
    uninstall = null;
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete document.documentElement.dataset.nav;
  });

  it('öffnet die gemerkte Seite an ihrer Scrollstelle, mit den Tabs von vorher', () => {
    localStorage.setItem(
      RELAUNCH_KEY,
      raw({
        path: '/lernen/intervals',
        scroll: 420,
        tabs: [[3, { path: '/statistik', scroll: 50 }]],
        at: NOW - 5 * 60_000,
      }),
    );
    const app = install();
    expect(app.state.location.pathname).toBe('/lernen/intervals');
    expect(window.location.hash).toBe('#/lernen/intervals');
    expect(takeScrollTarget(app.state.location.key)).toBe(420);
    expect(tabMemoryOf(3)).toEqual({ path: '/statistik', scroll: 50 });
  });

  it('nach mehr als 30 Minuten, im Browser-Tab und mit eigener Adresse bleibt alles, wie es ist', () => {
    localStorage.setItem(RELAUNCH_KEY, raw({ path: '/lernen', at: NOW - RELAUNCH_MAX_AGE_MS - 1 }));
    expect(install().state.location.pathname).toBe('/');
    uninstall?.();

    localStorage.setItem(RELAUNCH_KEY, raw({ path: '/lernen', scroll: 90 }));
    installed = false;
    expect(install().state.location.pathname).toBe('/');
    uninstall?.();

    installed = true;
    window.history.replaceState(null, '', '/#/suche?q=terz');
    const app = install();
    expect(app.state.location.pathname).toBe('/suche');
    expect(takeScrollTarget(app.state.location.key)).toBeNull();
  });

  it('merkt sich beim Verlassen Seite, Scrollstelle und Tabs', async () => {
    const app = install();
    await app.navigate('/lernen');
    await app.navigate('/lernen/intervals');
    scrollY = 300;
    window.dispatchEvent(new Event('pagehide'));
    expect(stored()).toEqual({
      path: '/lernen/intervals',
      scroll: 300,
      tabs: [
        [0, { path: '/', scroll: 0 }],
        [1, { path: '/lernen/intervals', scroll: 0 }],
      ],
      at: NOW,
    });
  });

  it('aus einer Lektion heraus beginnt der nächste Start auf der Startseite', async () => {
    const app = install();
    await app.navigate('/lernen/intervals');
    await app.navigate('/lernen/intervals/r8-r5-up/1');
    scrollY = 200;
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    visibility.mockRestore();
    expect(stored()).toMatchObject({ path: null, scroll: 0 });
  });

  it('im Browser-Tab merkt sich die App nichts', async () => {
    installed = false;
    const app = install();
    await app.navigate('/lernen');
    window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem(RELAUNCH_KEY)).toBeNull();
  });
});
