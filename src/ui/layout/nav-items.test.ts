import { describe, expect, it } from 'vitest';
import { isNavActive, NAV_ITEMS } from './nav-items';

const active = (pathname: string) =>
  NAV_ITEMS.filter((item) => isNavActive(item, pathname)).map((item) => item.to);

describe('Markierung in der Navigation', () => {
  it('Start nur auf der Startseite', () => {
    expect(active('/')).toEqual(['/']);
    expect(active('/lernen')).toEqual(['/lernen']);
  });

  it('Unterseiten markieren ihren Bereich', () => {
    expect(active('/lernen/intervals')).toEqual(['/lernen']);
    expect(active('/ueben/hoerschwelle')).toEqual(['/ueben']);
    expect(active('/sound-check')).toEqual(['/ueben']);
    expect(active('/ueber')).toEqual(['/einstellungen']);
  });

  it('ähnliche Anfänge zählen nicht', () => {
    expect(active('/uebersicht')).toEqual([]);
    expect(active('/suche')).toEqual([]);
  });
});
