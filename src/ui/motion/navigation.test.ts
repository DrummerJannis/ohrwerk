import { createHashRouter, NavigationType, type DataRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  amendBack,
  areaOf,
  installNavigation,
  lastScrollOf,
  navKind,
  previousEntry,
  stepsBackTo,
  tabMemoryOf,
  takeScrollTarget,
  type NavKindInput,
} from './navigation';

const base: NavKindInput = {
  action: NavigationType.Push,
  fromPathname: '/lernen',
  fromFocus: false,
  toPathname: '/lernen/intervals',
  toFocus: false,
  via: undefined,
  delta: 1,
  arrived: undefined,
  uaAnimated: false,
};

describe('navKind', () => {
  it('tiefer hinein heißt vorwärts, eine Ebene hinauf zurück', () => {
    expect(navKind(base)).toBe('forward');
    expect(navKind({ ...base, fromPathname: '/lernen/intervals', toPathname: '/lernen' })).toBe(
      'back',
    );
    expect(navKind({ ...base, toPathname: '/statistik' })).toBe('forward');
  });

  it('Lektionen kommen von unten und gehen nach unten', () => {
    expect(navKind({ ...base, toFocus: true })).toBe('up');
    expect(navKind({ ...base, fromFocus: true })).toBe('down');
    expect(navKind({ ...base, action: NavigationType.Pop, delta: -1, fromFocus: true })).toBe(
      'down',
    );
    expect(navKind({ ...base, action: NavigationType.Replace, fromFocus: true })).toBe('down');
  });

  it('Zurück im Verlauf kehrt um, wie man gekommen ist', () => {
    const pop = { ...base, action: NavigationType.Pop };
    expect(navKind({ ...pop, delta: -1, arrived: 'forward' })).toBe('back');
    expect(navKind({ ...pop, delta: -1, arrived: 'tab' })).toBe('tab');
    expect(navKind({ ...pop, delta: 1, arrived: 'forward' })).toBe('forward');
    expect(navKind({ ...pop, delta: 1, arrived: 'tab' })).toBe('tab');
  });

  it('hat der Browser schon selbst gewischt, kommt kein zweiter Übergang', () => {
    const pop = { ...base, action: NavigationType.Pop, delta: -1, arrived: 'forward' as const };
    expect(navKind({ ...pop, uaAnimated: true })).toBe('none');
    expect(navKind({ ...pop, uaAnimated: true, fromFocus: true })).toBe('none');
  });

  it('Tabs blenden über, Weiterleitungen haben keinen Übergang', () => {
    expect(navKind({ ...base, via: 'tab' })).toBe('tab');
    expect(navKind({ ...base, via: 'back' })).toBe('back');
    expect(navKind({ ...base, action: NavigationType.Replace })).toBe('none');
    expect(navKind({ ...base, action: NavigationType.Replace, via: 'back' })).toBe('back');
  });
});

describe('areaOf', () => {
  it('ordnet Seiten ihrem Tab zu', () => {
    expect(areaOf('/')).toBe(0);
    expect(areaOf('/lernen/intervals')).toBe(1);
    expect(areaOf('/sound-check')).toBe(2);
    expect(areaOf('/ueber')).toBe(4);
    expect(areaOf('/suche')).toBe(-1);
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
        { path: 'lernen/:courseId/:unitSlug', ...page },
        { path: 'lernen/:courseId/:unitSlug/:lessonId', ...focus },
        { path: 'ueben', ...page },
        { path: 'ueben/echo', ...focus },
        { path: 'ueben/improvisieren', ...focus },
        { path: 'statistik', ...page },
        { path: 'suche', ...page },
      ],
    },
  ];
}

let router: DataRouter;
let uninstall: () => void;
let scrollY = 0;

function setScroll(y: number) {
  scrollY = y;
  window.dispatchEvent(new Event('scroll'));
}

/** Wartet, bis der Router nach einem Schritt im Verlauf wieder still steht. */
async function settle(action: () => void) {
  const before = router.state.location.key;
  const done = new Promise<void>((resolve) => {
    const stop = router.subscribe((state) => {
      if (state.navigation.state === 'idle' && state.location.key !== before) {
        stop();
        resolve();
      }
    });
  });
  action();
  await done;
}

const nav = () => document.documentElement.dataset.nav;
const path = () => `${router.state.location.pathname}${router.state.location.search}`;
const idx = () => (window.history.state as { idx: number }).idx;

beforeEach(async () => {
  window.history.replaceState(null, '', '/#/');
  scrollY = 0;
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
  ({ router, uninstall } = installNavigation(() => createHashRouter(routes())));
  await router.navigate('/');
});

afterEach(() => {
  uninstall();
  router.dispose();
  delete document.documentElement.dataset.nav;
});

describe('installNavigation', () => {
  it('merkt sich die Scrollstelle und stellt sie beim Zurück wieder her', async () => {
    await router.navigate('/lernen');
    setScroll(640);
    await router.navigate('/lernen/intervals');
    expect(nav()).toBe('forward');
    expect(takeScrollTarget(router.state.location.key)).toBeNull();
    setScroll(90);
    await settle(() => void router.navigate(-1));
    expect(nav()).toBe('back');
    expect(path()).toBe('/lernen');
    expect(takeScrollTarget(router.state.location.key)).toBe(640);
    // Nur einmal abzuholen.
    expect(takeScrollTarget(router.state.location.key)).toBeNull();
    // Das Sandkorn der alten Seite liegt im Übergang, wo es auf dem Schirm war.
    expect(document.documentElement.style.getPropertyValue('--nav-old-y')).toBe('90px');
  });

  it('jeder Tab merkt sich seine letzte Seite, auch die Scrollstelle', async () => {
    await router.navigate('/lernen');
    await router.navigate('/lernen/intervals');
    setScroll(300);
    await router.navigate('/statistik', { state: { via: 'tab' } });
    expect(nav()).toBe('tab');
    expect(tabMemoryOf(1)).toEqual({ path: '/lernen/intervals', scroll: 300 });
    expect(tabMemoryOf(3)).toEqual({ path: '/statistik', scroll: 0 });
    // Zurück über einen Tab-Wechsel blendet ebenso über.
    await settle(() => void router.navigate(-1));
    expect(nav()).toBe('tab');
  });

  it('nur was man im Bereich geöffnet hat, gehört zu seinem Stapel', async () => {
    await router.navigate('/suche?q=quinte');
    await router.navigate('/lernen/intervals');
    expect(tabMemoryOf(1)).toBeUndefined();
    await router.navigate('/lernen');
    await router.navigate('/lernen/chords');
    expect(tabMemoryOf(1)?.path).toBe('/lernen/chords');
  });

  it('zählt die Schritte zurück zur ersten Seite eines Tabs', async () => {
    await router.navigate('/lernen');
    setScroll(120);
    await router.navigate('/lernen/intervals');
    await router.navigate('/lernen/intervals/r8-r5-up');
    expect(stepsBackTo('/lernen')).toBe(2);
    expect(stepsBackTo('/ueben')).toBe(0);
    expect(lastScrollOf('/lernen')).toBe(120);
    expect(previousEntry()?.path).toBe('/lernen/intervals');
  });

  it('Lektionen kommen als Blatt und bleiben nicht im Verlauf liegen', async () => {
    await router.navigate('/lernen');
    await router.navigate('/lernen/intervals');
    const course = idx();
    await router.navigate('/lernen/intervals/r8-r5-up/1');
    expect(nav()).toBe('up');
    // „Zum Kurs“ geht einen Schritt zurück statt eine neue Seite zu stapeln.
    await router.navigate('/lernen/intervals');
    expect(nav()).toBe('down');
    expect(idx()).toBe(course);
    // Die nächste Lektion ersetzt die vorige und schiebt sich von rechts herein.
    await router.navigate('/lernen/intervals/r8-r5-up/1');
    await router.navigate('/lernen/intervals/r8-r5-up/2');
    expect(nav()).toBe('forward');
    expect(idx()).toBe(course + 1);
    // Woanders hin ersetzt das Blatt ebenso.
    await router.navigate('/statistik');
    expect(nav()).toBe('down');
    expect(idx()).toBe(course + 1);
    expect(path()).toBe('/statistik');
  });

  it('Übung zu Übung ersetzt, Zustand bleibt erhalten', async () => {
    await router.navigate('/ueben');
    await router.navigate('/ueben/echo');
    await router.navigate('/ueben/improvisieren', { state: { resume: true } });
    expect(nav()).toBe('forward');
    expect(router.state.location.state).toEqual({ resume: true, via: 'forward' });
    expect(previousEntry()?.path).toBe('/ueben');
  });

  it('zurück zur Seite davor mit neuer Suche: ein Schritt zurück, die Adresse bekommt sie mit', async () => {
    await router.navigate('/ueben');
    const practice = idx();
    setScroll(210);
    await router.navigate('/ueben/echo');
    // Der Weg führt zur selben Seite wie die davor, nur mit Tonart: kein neuer Eintrag.
    await router.navigate('/ueben?tonart=G');
    expect(path()).toBe('/ueben?tonart=G');
    expect(window.location.hash).toBe('#/ueben?tonart=G');
    expect(idx()).toBe(practice);
    expect(nav()).toBe('down');
    expect(takeScrollTarget(router.state.location.key)).toBe(210);
    // Ohne eigene Suche behält die Seite davor ihre.
    await router.navigate('/ueben/echo');
    await router.navigate('/ueben');
    expect(path()).toBe('/ueben?tonart=G');
    expect(idx()).toBe(practice);
  });

  it('amendBack gilt nur für dieselbe Seite und nur für den nächsten Schritt zurück', async () => {
    await router.navigate('/lernen');
    await router.navigate('/lernen/intervals');
    amendBack('/statistik?woche=2');
    await settle(() => void router.navigate(-1));
    expect(path()).toBe('/lernen');
    await router.navigate('/lernen/intervals');
    amendBack('/lernen?filter=hoeren');
    await settle(() => void router.navigate(-1));
    expect(path()).toBe('/lernen?filter=hoeren');
    expect(nav()).toBe('back');
  });

  it('eine eingetippte Adresse geht sofort durch, ohne Übergang, und zählt als neuer Eintrag', async () => {
    await router.navigate('/lernen');
    const learn = idx();
    await settle(() => {
      window.history.pushState(null, '', '#/statistik');
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(path()).toBe('/statistik');
    expect(nav()).toBe('none');
    expect(previousEntry()?.path).toBe('/lernen');
    expect(learn).toBeGreaterThanOrEqual(0);
  });

  it('nach einem Wischen vom Rand zeigt die App keinen zweiten Übergang', async () => {
    await router.navigate('/lernen');
    await router.navigate('/lernen/intervals');
    window.dispatchEvent(Object.assign(new Event('touchstart'), { touches: [{ clientX: 4 }] }));
    window.dispatchEvent(new Event('touchcancel'));
    await settle(() => {
      window.history.back();
    });
    expect(nav()).toBe('none');
    // Danach wieder wie gewohnt.
    await router.navigate('/lernen/chords');
    expect(nav()).toBe('forward');
  });
});
