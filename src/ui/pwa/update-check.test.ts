import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkForUpdatesOnReturn, UPDATE_CHECK_INTERVAL_MS } from './update-check';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('checkForUpdatesOnReturn', () => {
  let stop: (() => void) | undefined;
  afterEach(() => {
    stop?.();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  it('fragt beim Zurückkehren nach einer neuen Version, höchstens einmal pro Stunde', () => {
    let time = 0;
    const update = vi.fn(() => Promise.resolve());
    stop = checkForUpdatesOnReturn({ update }, () => time);

    // Gleich nach dem Start: noch nicht (der Browser hat gerade erst selbst geprüft).
    setVisibility('hidden');
    setVisibility('visible');
    expect(update).not.toHaveBeenCalled();

    // Nach einer Nacht im Hintergrund: einmal fragen.
    time = 8 * UPDATE_CHECK_INTERVAL_MS;
    setVisibility('hidden');
    expect(update).not.toHaveBeenCalled();
    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(1);

    // Kurz darauf noch einmal zurück: nicht schon wieder.
    time += 60_000;
    setVisibility('hidden');
    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('übersteht ein fehlgeschlagenes Update und fragt offline gar nicht', async () => {
    let time = 0;
    const update = vi.fn(() => Promise.reject(new Error('offline')));
    stop = checkForUpdatesOnReturn({ update }, () => time);
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    time = 2 * UPDATE_CHECK_INTERVAL_MS;
    setVisibility('visible');
    expect(update).not.toHaveBeenCalled();

    online.mockReturnValue(true);
    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(1);
    // Die Ablehnung wird abgefangen (sonst schlüge der Test wegen „unhandled rejection“ fehl).
    await Promise.resolve();
  });

  it('meldet sich wieder ab', () => {
    let time = 0;
    const update = vi.fn(() => Promise.resolve());
    checkForUpdatesOnReturn({ update }, () => time)();
    time = 2 * UPDATE_CHECK_INTERVAL_MS;
    setVisibility('visible');
    expect(update).not.toHaveBeenCalled();
  });
});
