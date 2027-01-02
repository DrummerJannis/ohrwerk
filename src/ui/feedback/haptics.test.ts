import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/state/settings-store';
import {
  haptic,
  IOS_TICKS,
  isAppleTouch,
  keepInPage,
  listenForTapTicks,
  TICKER_ID,
  ticksBySwitch,
  VIBRATION,
  type HapticKind,
} from './haptics';

describe('isAppleTouch', () => {
  it('erkennt iPhone und iPad, auch iPadOS mit Mac-Kennung', () => {
    expect(isAppleTouch('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)', 5)).toBe(true);
    expect(isAppleTouch('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isAppleTouch('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isAppleTouch('Mozilla/5.0 (X11; Linux x86_64)', 0)).toBe(false);
  });
});

describe('haptic', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'vibrate');

  beforeEach(() => {
    useSettings.setState({ haptics: true });
  });

  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'vibrate', original);
    else Reflect.deleteProperty(navigator, 'vibrate');
    vi.restoreAllMocks();
  });

  it('nutzt die Vibration API mit kurzen Mustern', () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    haptic('right');
    haptic('wrong');
    expect(vibrate).toHaveBeenNthCalledWith(1, VIBRATION.right);
    expect(vibrate).toHaveBeenNthCalledWith(2, [...(VIBRATION.wrong as readonly number[])]);
  });

  it('bleibt still, wenn Vibration in den Einstellungen aus ist', () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    useSettings.setState({ haptics: false });
    haptic('done');
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('tickt auf dem iPhone über einen unsichtbaren Schalter, ohne dass der Klick weiterläuft', () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)',
    );
    const onDocumentClick = vi.fn();
    document.addEventListener('click', onDocumentClick);
    vi.useFakeTimers();
    try {
      haptic('wrong');
      const input = document.querySelector<HTMLInputElement>('label[aria-hidden] input[switch]');
      expect(input).not.toBeNull();
      expect(input?.checked).toBe(true);
      vi.advanceTimersByTime(Math.max(...IOS_TICKS.wrong));
      expect(input?.checked).toBe(false);
      expect(onDocumentClick).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      document.removeEventListener('click', onDocumentClick);
    }
  });

  it('weiß, wo nur der Schalter tickt: iPhone ohne Vibration API', () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    const agent = vi.spyOn(navigator, 'userAgent', 'get');
    agent.mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X)');
    expect(ticksBySwitch()).toBe(true);
    agent.mockReturnValue('Mozilla/5.0 (Linux; Android 15)');
    expect(ticksBySwitch()).toBe(false);
    Object.defineProperty(navigator, 'vibrate', { value: () => true, configurable: true });
    agent.mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X)');
    expect(ticksBySwitch()).toBe(false);
  });

  it('Tick-Fläche: Beim Antippen schaltet der Finger den Schalter um, aber nur wenn es einrastet', () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X)',
    );
    listenForTapTicks();
    const button = document.createElement('button');
    const surface = document.createElement('label');
    surface.dataset.tapTick = '';
    button.append(surface);
    document.body.append(button);
    let kind: HapticKind | null = 'right';
    let pointed: string | null = null;
    button.addEventListener('click', () => {
      if (kind) haptic(kind);
      pointed = surface.getAttribute('for');
    });
    // Ein Finger auf der Fläche (kein Klick per Skript).
    const tap = () =>
      surface.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    const scripted = vi.spyOn(HTMLElement.prototype, 'click');
    vi.useFakeTimers();
    try {
      tap();
      const input = document.getElementById(TICKER_ID) as HTMLInputElement | null;
      // Während des Antippens zeigt die Fläche auf den Schalter; der Browser schaltet ihn um, und
      // kein zweiter Tick kommt per Skript.
      expect(pointed).toBe(TICKER_ID);
      expect(input?.checked).toBe(true);
      expect(scripted).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(surface.hasAttribute('for')).toBe(false);

      // Serie: der erste Tick vom Finger, die übrigen wie bisher per Skript (bis iOS 26.4).
      kind = 'streak';
      tap();
      expect(pointed).toBe(TICKER_ID);
      expect(scripted).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(scripted).toHaveBeenCalledTimes(IOS_TICKS.streak.length - 1);
      scripted.mockClear();

      // Falsch zeigt nie auf den Schalter; sein Muster geht ganz per Skript (ab 26.5 still).
      kind = 'wrong';
      tap();
      expect(pointed).toBeNull();
      vi.runAllTimers();
      expect(scripted).toHaveBeenCalledTimes(IOS_TICKS.wrong.length);
      scripted.mockClear();

      // Ohne Rückmeldung tickt Antippen nicht, mit „Vibration“ aus auch nicht.
      kind = null;
      tap();
      expect(pointed).toBeNull();
      useSettings.setState({ haptics: false });
      kind = 'right';
      tap();
      expect(pointed).toBeNull();
      vi.runAllTimers();
      expect(scripted).not.toHaveBeenCalled();
      useSettings.setState({ haptics: true });

      // Außerhalb eines Antippens bleibt es beim alten Weg (tickt bis iOS 26.4).
      haptic('right');
      expect(scripted).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
      button.remove();
    }
  });

  it('Tick-Fläche bleibt bis zum Ende des Klicks in der Seite, auch wenn React sie entfernt', async () => {
    const button = document.createElement('button');
    const surface = document.createElement('label');
    surface.dataset.tapTick = '';
    button.append(surface);
    document.body.append(button);
    const keeper = keepInPage(surface);
    // Die Rückmeldung ersetzt den Knopf mitten im Klick.
    button.remove();
    await Promise.resolve();
    expect(surface.isConnected).toBe(true);
    expect(surface.hidden).toBe(true);
    expect(surface.parentElement).toBe(document.body);
    keeper?.disconnect();
    surface.remove();
    // Bleibt sie stehen, rührt sie sich nicht.
    const other = document.createElement('label');
    document.body.append(other);
    const still = keepInPage(other);
    document.body.append(document.createElement('div'));
    await Promise.resolve();
    expect(other.parentElement).toBe(document.body);
    expect(other.hidden).toBe(false);
    still?.disconnect();
    other.remove();
  });

  it('macht am Computer nichts', () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');
    expect(() => {
      haptic('streak');
    }).not.toThrow();
  });
});
