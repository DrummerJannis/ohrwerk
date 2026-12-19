import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { msUntilNextDay, useDayKey } from './useDayKey';

describe('useDayKey', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('wechselt um Mitternacht auf den neuen Tag', () => {
    vi.setSystemTime(new Date(2026, 11, 19, 23, 59, 0));
    const { result } = renderHook(() => useDayKey());
    expect(result.current).toBe('2026-12-19');
    act(() => {
      vi.advanceTimersByTime(62_000);
    });
    expect(result.current).toBe('2026-12-20');
    // Auch die nächste Mitternacht wird bemerkt.
    act(() => {
      vi.advanceTimersByTime(24 * 3600_000);
    });
    expect(result.current).toBe('2026-12-21');
  });

  it('bemerkt den neuen Tag, wenn die App wieder sichtbar wird', () => {
    vi.setSystemTime(new Date(2026, 11, 19, 22, 0, 0));
    const { result } = renderHook(() => useDayKey());
    expect(result.current).toBe('2026-12-19');
    // Über Nacht im Hintergrund: Die Uhr läuft weiter, Zeitgeber feuern nicht.
    vi.setSystemTime(new Date(2026, 11, 20, 7, 30, 0));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-12-20');
  });
});

describe('msUntilNextDay', () => {
  it('rechnet bis kurz nach Mitternacht, auch am Tag der Zeitumstellung', () => {
    expect(msUntilNextDay(new Date(2026, 11, 19, 23, 59, 0))).toBe(61_000);
    // 28./29. März 2026: Umstellung auf Sommerzeit (in Mitteleuropa 23 Stunden).
    const before = new Date(2026, 2, 29, 0, 0, 1);
    const wait = msUntilNextDay(before);
    const after = new Date(before.getTime() + wait);
    expect(after.getDate()).toBe(30);
    expect(after.getHours()).toBe(0);
  });

  it('kurz vor Mitternacht: knapp über eine Sekunde, direkt danach: ein ganzer Tag', () => {
    expect(msUntilNextDay(new Date(2026, 11, 19, 23, 59, 59, 900))).toBe(1100);
    expect(msUntilNextDay(new Date(2026, 11, 20, 0, 0, 1))).toBe(24 * 3600_000);
  });
});
