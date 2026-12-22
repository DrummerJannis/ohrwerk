import { describe, expect, it } from 'vitest';
import { parseLch, remember } from './plate-paint';

describe('remember', () => {
  it('malt je Schlüssel nur einmal', () => {
    const store = new Map<string, number>();
    let made = 0;
    const make = () => ++made;
    expect(remember(store, 'a', make, 3)).toBe(1);
    expect(remember(store, 'a', make, 3)).toBe(1);
    expect(made).toBe(1);
  });

  it('behält auch leere Ergebnisse (kein 2D-Kontext)', () => {
    const store = new Map<string, null>();
    let calls = 0;
    const make = () => {
      calls++;
      return null;
    };
    remember(store, 'x', make, 2);
    remember(store, 'x', make, 2);
    expect(calls).toBe(1);
  });

  it('wirft das am längsten Unbenutzte hinaus', () => {
    const store = new Map<string, string>();
    remember(store, 'a', () => 'A', 2);
    remember(store, 'b', () => 'B', 2);
    remember(store, 'a', () => 'A2', 2); // a frisch benutzt
    remember(store, 'c', () => 'C', 2); // b fällt heraus
    expect([...store.keys()].sort()).toEqual(['a', 'c']);
    expect(remember(store, 'a', () => 'A3', 2)).toBe('A');
  });
});

describe('parseLch', () => {
  it('liest Zahl und Prozent', () => {
    expect(parseLch('oklch(0.3 0.04 198)')).toEqual({ l: 0.3, c: 0.04, h: 198 });
    expect(parseLch('oklch(62% 0.07 82 / 0.17)')).toEqual({ l: 0.62, c: 0.07, h: 82 });
    expect(parseLch('rgb(0 0 0)')).toBeNull();
  });
});
