import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useToasts } from '../components/toast-store';
import { UpdatePrompt } from './UpdatePrompt';

/** Das Modul von vite-plugin-pwa entsteht erst beim Bauen: hier ein steuerbarer Ersatz. */
const pwa = vi.hoisted(() => ({
  /** Liegt beim ersten Zeichnen schon eine neue Version bereit? */
  waiting: false,
  update: vi.fn<(reload?: boolean) => Promise<void>>(() => Promise.resolve()),
  /** Wartet eine unterbrochene Lektion oder ein Tagestraining aufs Weitermachen (D-163)? */
  resuming: null as 'lesson' | 'daily' | null,
}));

vi.mock('./register-sw', () => ({
  useRegisterSW: () => ({
    needRefresh: useState(pwa.waiting),
    offlineReady: useState(false),
    updateServiceWorker: pwa.update,
  }),
}));

vi.mock('@/ui/session/unfinished', () => ({
  readUnfinished: (kind: string) => (pwa.resuming === kind ? { kind } : null),
}));

/** Bis die Prüfung auf unterbrochene Lektionen geladen ist: Sie kommt erst bei Bedarf. */
const settle = () => act(() => vi.dynamicImportSettled());

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** Wie vom Home-Bildschirm gestartet (Safari meldet das über navigator.standalone). */
function asInstalledApp() {
  Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
}

const messages = () => useToasts.getState().toasts.map((toast) => toast.message);

afterEach(() => {
  pwa.waiting = false;
  pwa.resuming = null;
  pwa.update.mockClear();
  useToasts.setState({ toasts: [] });
  Reflect.deleteProperty(navigator, 'standalone');
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  document.body.replaceChildren();
});

describe('UpdatePrompt', () => {
  it('meldet eine neue Version im Browser-Tab mit „Neu laden“ und lädt nicht von selbst', async () => {
    pwa.waiting = true;
    render(<UpdatePrompt quiet />);
    expect(messages()).toEqual(['Eine neue Version ist verfügbar.']);
    await settle();
    setVisibility('hidden');
    expect(pwa.update).not.toHaveBeenCalled();
  });

  it('übernimmt sie in der installierten App leise, sobald man die App verlässt (D-187)', async () => {
    asInstalledApp();
    pwa.waiting = true;
    render(<UpdatePrompt quiet />);
    await settle();
    expect(messages()).toEqual([]);
    expect(pwa.update).not.toHaveBeenCalled();
    setVisibility('hidden');
    expect(pwa.update).toHaveBeenCalledWith(true);
  });

  it('wartet in Lektionen, auf anderen Seiten und bei offenem Blatt aufs nächste Mal', async () => {
    asInstalledApp();
    pwa.waiting = true;
    const { rerender } = render(<UpdatePrompt quiet paused />);
    await settle();
    setVisibility('hidden');
    setVisibility('visible');
    rerender(<UpdatePrompt quiet={false} />);
    setVisibility('hidden');
    setVisibility('visible');

    const sheet = document.createElement('dialog');
    sheet.setAttribute('open', '');
    document.body.append(sheet);
    rerender(<UpdatePrompt quiet />);
    setVisibility('hidden');
    setVisibility('visible');
    expect(pwa.update).not.toHaveBeenCalled();
    expect(messages()).toEqual([]);

    sheet.remove();
    setVisibility('hidden');
    expect(pwa.update).toHaveBeenCalledTimes(1);
  });

  it('wartet, solange eine unterbrochene Lektion oder ein Tagestraining aufs Weitermachen wartet', async () => {
    asInstalledApp();
    pwa.waiting = true;
    pwa.resuming = 'lesson';
    render(<UpdatePrompt quiet />);
    await settle();
    setVisibility('hidden');
    setVisibility('visible');
    pwa.resuming = 'daily';
    setVisibility('hidden');
    setVisibility('visible');
    expect(pwa.update).not.toHaveBeenCalled();

    // Fertig gespielt oder verworfen: beim nächsten Verlassen.
    pwa.resuming = null;
    setVisibility('hidden');
    expect(pwa.update).toHaveBeenCalledWith(true);
  });

  it('war die App schon weg, bevor die Prüfung geladen war, übernimmt sie gleich danach', async () => {
    asInstalledApp();
    pwa.waiting = true;
    render(<UpdatePrompt quiet />);
    setVisibility('hidden');
    expect(pwa.update).not.toHaveBeenCalled();
    await settle();
    expect(pwa.update).toHaveBeenCalledWith(true);
  });

  it('tut nichts, solange keine neue Version bereitliegt', async () => {
    asInstalledApp();
    render(<UpdatePrompt quiet />);
    await settle();
    setVisibility('hidden');
    expect(pwa.update).not.toHaveBeenCalled();
    expect(messages()).toEqual([]);
  });
});
