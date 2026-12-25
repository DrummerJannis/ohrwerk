import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_GRACE_MS, useActiveTime } from './use-active-time';

// Gespeichert wird nicht wirklich: Nur die gezählte Zeit interessiert hier.
const record = vi.hoisted(() =>
  vi.fn<(type: string, startedAt: number, activeMs: number) => Promise<void>>(() =>
    Promise.resolve(),
  ),
);
vi.mock('@/data/repos', () => ({ recordPracticeTime: record }));

let visibility: DocumentVisibilityState = 'visible';

function setVisibility(value: DocumentVisibilityState) {
  visibility = value;
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Gezählte Zeiten in ms, in der Reihenfolge der Speicherungen. */
function recorded(): number[] {
  return record.mock.calls.map((call) => call[2]);
}

describe('useActiveTime (Heraushören, D-142)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 20, 0, 0));
    record.mockClear();
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibility,
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('zählt nur, solange die Musik läuft', () => {
    const { rerender, unmount } = renderHook(
      ({ running }) => useActiveTime('transcribe', running),
      {
        initialProps: { running: false },
      },
    );
    wait(10_000);
    rerender({ running: true });
    wait(5_000);
    rerender({ running: false });
    wait(60_000);
    unmount();
    expect(recorded()).toEqual([5_000]);
    expect(record.mock.calls[0]?.[0]).toBe('transcribe');
  });

  it('nach einem eigenen Ton zählen noch die nächsten Sekunden', () => {
    const { result, unmount } = renderHook(() => useActiveTime('transcribe', false));
    act(() => {
      result.current();
    });
    wait(5 * ACTIVE_GRACE_MS);
    unmount();
    expect(recorded()).toEqual([ACTIVE_GRACE_MS]);
  });

  it('unsichtbar zählt nicht, auch wenn die Musik im Hintergrund weiterläuft', () => {
    const { rerender, unmount } = renderHook(
      ({ running }) => useActiveTime('transcribe', running),
      {
        initialProps: { running: true },
      },
    );
    wait(3_000);
    // In eine andere App: Die bis dahin gezählte Zeit wird gespeichert.
    setVisibility('hidden');
    expect(recorded()).toEqual([3_000]);
    // Gesperrt: anhalten und weiterspielen über den Sperrbildschirm.
    wait(10_000);
    rerender({ running: false });
    wait(10_000);
    rerender({ running: true });
    wait(10_000);
    rerender({ running: false });
    wait(10_000);
    // Zurück in der App, die Musik läuft wieder: Es zählt ab jetzt.
    setVisibility('visible');
    rerender({ running: true });
    wait(2_000);
    unmount();
    expect(recorded()).toEqual([3_000, 2_000]);
  });

  it('weniger als eine Sekunde wird nicht gespeichert', () => {
    const { rerender, unmount } = renderHook(
      ({ running }) => useActiveTime('transcribe', running),
      {
        initialProps: { running: true },
      },
    );
    wait(800);
    rerender({ running: false });
    unmount();
    expect(recorded()).toEqual([]);
  });
});
