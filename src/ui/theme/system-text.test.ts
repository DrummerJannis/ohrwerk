import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/state/settings-store';
import {
  effectiveFontScale,
  hasSystemText,
  PROBE_ATTRIBUTE,
  readSystemTextScale,
  refreshSystemText,
  resetSystemTextForTests,
  scaleFromPx,
  SYSTEM_BODY_PX,
  useFontScale,
  useSystemTextScale,
  watchSystemText,
} from './system-text';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

/** Safari am iPhone nachstellen: Systemschrift bekannt, gemessen in `px`. */
function fakeSafari(userAgent: string, px: () => number): void {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  vi.stubGlobal('CSS', {
    supports: (property: string, value: string) =>
      property === 'font' && value === '-apple-system-body',
  });
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = original(element, pseudo);
    if (!element.hasAttribute(PROBE_ATTRIBUTE)) return style;
    return new Proxy(style, {
      get: (target, key): unknown => (key === 'fontSize' ? `${px()}px` : Reflect.get(target, key)),
    });
  });
}

describe('Textgröße des iPhones (D-183)', () => {
  beforeEach(() => {
    resetSystemTextForTests();
  });
  afterEach(() => {
    resetSystemTextForTests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('17 px sind die Standardgröße, größere Schrift gibt einen größeren Faktor', () => {
    expect(scaleFromPx(SYSTEM_BODY_PX)).toBe(1);
    expect(scaleFromPx(19)).toBe(1.118);
    expect(scaleFromPx(23)).toBe(1.353);
    expect(scaleFromPx(14)).toBe(0.824);
    expect(scaleFromPx(0)).toBeNull();
    expect(scaleFromPx(Number.NaN)).toBeNull();
  });

  it('eigene Einstellung mal Systemschrift, nie unter 100 % und nie über 150 %', () => {
    // Ohne Systemschrift (Mac, Android) bleibt es bei der eigenen Einstellung.
    expect(effectiveFontScale(1, null)).toBe(1);
    expect(effectiveFontScale(1.3, null)).toBe(1.3);
    // Standardgröße am iPhone: nichts ändert sich.
    expect(effectiveFontScale(1, 1)).toBe(1);
    expect(effectiveFontScale(1.2, 1)).toBe(1.2);
    // Größere Schrift am iPhone kommt dazu.
    expect(effectiveFontScale(1, 1.118)).toBe(1.118);
    expect(effectiveFontScale(1.2, 1.118)).toBe(1.342);
    // Kleinere Schrift am iPhone macht die App nicht kleiner als bisher.
    expect(effectiveFontScale(1, 0.824)).toBe(1);
    expect(effectiveFontScale(1.1, 0.824)).toBe(1.1);
    // Riesige Schrift (Bedienungshilfen): höchstens 150 %, der geprüfte Bereich.
    expect(effectiveFontScale(1, 3.1)).toBe(1.5);
    expect(effectiveFontScale(1.5, 1.353)).toBe(1.5);
    expect(effectiveFontScale(Number.NaN, 1.2)).toBe(1.2);
  });

  it('misst nur auf iPhone und iPad, wo Safari die Systemschrift kennt', () => {
    // jsdom: kein Safari.
    expect(hasSystemText()).toBe(false);
    expect(readSystemTextScale()).toBeNull();

    fakeSafari(MAC, () => 13);
    // Mac (ohne Touchscreen): Die Systemschrift meint dort etwas anderes.
    expect(hasSystemText()).toBe(false);
    expect(readSystemTextScale()).toBeNull();
    expect(document.querySelector(`[${PROBE_ATTRIBUTE}]`)).toBeNull();
  });

  it('iPhone: misst an einer unsichtbaren Sonde und merkt Änderungen beim Zurückkehren', () => {
    let px = 21;
    fakeSafari(IPHONE, () => px);
    expect(hasSystemText()).toBe(true);
    expect(readSystemTextScale()).toBe(1.235);
    const probe = document.querySelector<HTMLElement>(`[${PROBE_ATTRIBUTE}]`);
    expect(probe?.getAttribute('aria-hidden')).toBe('true');
    expect(probe?.style.visibility).toBe('hidden');
    // Nur eine Sonde, auch bei mehreren Messungen.
    readSystemTextScale();
    expect(document.querySelectorAll(`[${PROBE_ATTRIBUTE}]`)).toHaveLength(1);

    const stop = watchSystemText();
    const { result } = renderHook(() => ({ system: useSystemTextScale(), shown: useFontScale() }));
    expect(result.current).toEqual({ system: 1.235, shown: 1.235 });
    // Textgröße in den Einstellungen geändert, zurück in der App: neu gemessen.
    px = 17;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toEqual({ system: 1, shown: 1 });
    // Die eigene Einstellung kommt dazu.
    px = 19;
    act(() => {
      useSettings.setState({ fontScale: 1.2 });
      refreshSystemText();
    });
    expect(result.current).toEqual({ system: 1.118, shown: 1.342 });
    stop();
    // Nach dem Abmelden misst der Wechsel nicht mehr.
    px = 17;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current.system).toBe(1.118);
    act(() => {
      useSettings.setState({ fontScale: 1 });
    });
  });

  it('iPad meldet sich als Mac mit Touchscreen und zählt mit', () => {
    fakeSafari(MAC, () => 19);
    // jsdom kennt keine Touchpunkte: für diesen Test nachtragen.
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 });
    try {
      expect(hasSystemText()).toBe(true);
      expect(readSystemTextScale()).toBe(1.118);
    } finally {
      Reflect.deleteProperty(navigator, 'maxTouchPoints');
    }
  });
});
