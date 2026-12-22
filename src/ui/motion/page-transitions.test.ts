import { createMemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { trackNavigationDirection } from './page-transitions';

function setup(start = '/lernen') {
  const router = createMemoryRouter([{ path: '*', Component: () => null }], {
    initialEntries: [start],
  });
  trackNavigationDirection(router);
  return router;
}

afterEach(() => {
  delete document.documentElement.dataset.nav;
});

describe('trackNavigationDirection', () => {
  it('tiefer hinein und zur Seite heißt vorwärts', async () => {
    const router = setup();
    await router.navigate('/lernen/intervals');
    expect(document.documentElement.dataset.nav).toBe('forward');
    await router.navigate('/ueben');
    expect(document.documentElement.dataset.nav).toBe('forward');
  });

  it('eine Ebene hinauf und Zurück im Verlauf heißt zurück', async () => {
    const router = setup('/lernen/intervals');
    await router.navigate('/lernen');
    expect(document.documentElement.dataset.nav).toBe('back');
    await router.navigate('/lernen/intervals/r8-r5-up');
    await router.navigate(-1);
    expect(document.documentElement.dataset.nav).toBe('back');
  });

  it('Weiterleitungen bekommen keinen Übergang', async () => {
    const router = setup();
    await router.navigate('/start', { replace: true });
    expect(document.documentElement.dataset.nav).toBe('none');
  });
});
