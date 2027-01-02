import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetPrimed, peekPrimed, primedQuery } from '@/data/primed';
import { browserShowsNavigation } from './navigation';
import { routeLoader } from './route-data';

vi.mock('./navigation', () => ({ browserShowsNavigation: vi.fn(() => false) }));

const request = (path: string) => new Request(`http://localhost${path}`);
const params = {};

beforeEach(() => {
  forgetPrimed();
  vi.mocked(browserShowsNavigation).mockReturnValue(false);
});

describe('routeLoader (D-189)', () => {
  it('lädt vor dem Wechsel, was die neue Seite zuerst zeigt', async () => {
    const answer = primedQuery('test:answer', () => Promise.resolve(42));
    const loader = routeLoader(() => [answer]);
    await expect(loader({ request: request('/'), params })).resolves.toBeNull();
    expect(peekPrimed(answer)).toBe(42);
  });

  it('kennt die Adresse der neuen Seite samt Suche und Pfadteilen', async () => {
    const seen: string[] = [];
    const loader = routeLoader((url, parts) => {
      seen.push(`${url.pathname}${url.search} ${parts.id ?? '-'}`);
      return [];
    });
    await loader({ request: request('/statistik?ansicht=details'), params });
    await loader({ request: request('/ueben/eigene/7'), params: { id: '7' } });
    expect(seen).toEqual(['/statistik?ansicht=details -', '/ueben/eigene/7 7']);
  });

  it('wartet auf nichts, wenn der Browser den Wechsel schon gezeigt hat (Wischen zurück)', async () => {
    vi.mocked(browserShowsNavigation).mockReturnValue(true);
    const run = vi.fn(() => Promise.resolve(1));
    const loader = routeLoader(() => [primedQuery('test:one', run)]);
    await loader({ request: request('/'), params });
    expect(run).not.toHaveBeenCalled();
  });

  it('bleibt still, auch wenn schon das Zusammenstellen scheitert', async () => {
    const loader = routeLoader(() => {
      throw new Error('kaputt');
    });
    await expect(loader({ request: request('/'), params })).resolves.toBeNull();
  });
});
