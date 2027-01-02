import { createMemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { warmRoutes, warmTargets } from './warm-routes';

function setup() {
  const loads: string[] = [];
  const lazy = (name: string) => () => {
    loads.push(name);
    return Promise.resolve({ Component: () => null });
  };
  const router = createMemoryRouter([
    {
      path: '/',
      children: [
        {
          children: [
            { index: true, lazy: lazy('start') },
            { path: 'lernen', lazy: lazy('lernen') },
            { path: 'lernen/:courseId', lazy: lazy('kurs') },
            { path: 'ueben', lazy: lazy('ueben') },
            { path: 'ueber', lazy: lazy('ueber') },
          ],
        },
      ],
    },
  ]);
  return { router, loads };
}

describe('warmTargets', () => {
  it('nimmt die Startseite zuerst, dann die Pfade in ihrer Reihenfolge, Unbekanntes fällt weg', () => {
    const { router } = setup();
    const targets = warmTargets(router.routes, ['ueben', 'lernen/:courseId', 'gibt-es-nicht']);
    expect(targets.map((route) => (route.index ? '(start)' : route.path))).toEqual([
      '(start)',
      'ueben',
      'lernen/:courseId',
    ]);
  });
});

describe('warmRoutes', () => {
  it('lädt je ruhigem Moment eine Seite und lässt nicht genannte aus', async () => {
    const { router, loads } = setup();
    await vi.waitFor(() => {
      expect(router.state.initialized).toBe(true);
    });
    loads.length = 0;
    const queue: (() => void)[] = [];
    warmRoutes(router.routes, ['lernen', 'ueben'], (run) => queue.push(run));
    const step = async () => {
      queue.shift()?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    // Die Startseite hat der Router schon selbst geladen: Sie steht nicht mehr an.
    await step();
    expect(loads).toEqual(['lernen']);
    await step();
    expect(loads).toEqual(['lernen', 'ueben']);
    await step();
    expect(loads).toEqual(['lernen', 'ueben']);
    expect(queue).toHaveLength(0);
  });

  it('hört nach dem Abbrechen auf', () => {
    const { router, loads } = setup();
    const queue: (() => void)[] = [];
    const stop = warmRoutes(router.routes, ['lernen'], (run) => queue.push(run));
    stop();
    queue.shift()?.();
    expect(loads.filter((name) => name !== 'start')).toEqual([]);
  });
});
