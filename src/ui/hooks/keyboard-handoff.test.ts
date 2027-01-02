import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HANDOFF_MS, holdKeyboard, keyboardHeld, takeKeyboard } from './keyboard-handoff';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';
// iPadOS meldet sich als Mac, nur mit Touchscreen.
const MAC_OR_IPAD =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Safari/605.1.15';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

function device(userAgent: string, touchPoints: number): void {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  Object.defineProperty(navigator, 'maxTouchPoints', {
    configurable: true,
    get: () => touchPoints,
  });
}

const proxies = () => document.querySelectorAll<HTMLInputElement>('[data-keyboard-handoff]');

describe('Tastatur gleich beim Antippen der Lupe (D-186)', () => {
  let field: HTMLInputElement;

  beforeEach(() => {
    vi.useFakeTimers();
    field = document.createElement('input');
    field.type = 'search';
    document.body.append(field);
  });

  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
    document.body.innerHTML = '';
  });

  it('am iPhone nimmt ein unsichtbares Feld den Fokus sofort, das Suchfeld übernimmt ihn', () => {
    device(IPHONE, 5);
    holdKeyboard();
    const [proxy] = proxies();
    expect(proxies()).toHaveLength(1);
    expect(document.activeElement).toBe(proxy);
    expect(keyboardHeld()).toBe(true);
    // Dieselbe Tastatur wie im Suchfeld; für Vorlesen und Tabulator unsichtbar; ohne Zoom.
    expect(proxy?.type).toBe('search');
    expect(proxy?.enterKeyHint).toBe('search');
    expect(proxy?.getAttribute('aria-hidden')).toBe('true');
    expect(proxy?.tabIndex).toBe(-1);
    expect(proxy?.style.fontSize).toBe('16px');

    takeKeyboard(field);
    expect(document.activeElement).toBe(field);
    expect(proxies()).toHaveLength(0);
    expect(keyboardHeld()).toBe(false);
  });

  it('was bis zum Übergeben getippt war, kommt als Eingabe im Suchfeld an', () => {
    device(IPHONE, 5);
    holdKeyboard();
    const [proxy] = proxies();
    if (!proxy) throw new Error('kein Feld');
    proxy.value = 'Quin';
    const inputs: string[] = [];
    field.addEventListener('input', () => inputs.push(field.value));
    takeKeyboard(field);
    expect(inputs).toEqual(['Quin']);
  });

  it('kommt keine Seite, die übernimmt, geht die Tastatur nach 1,5 Sekunden wieder zu', () => {
    device(IPHONE, 5);
    holdKeyboard();
    vi.advanceTimersByTime(HANDOFF_MS - 1);
    expect(keyboardHeld()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(keyboardHeld()).toBe(false);
    expect(proxies()).toHaveLength(0);
    expect(document.activeElement).toBe(document.body);
  });

  it('zweimal schnell getippt: ein Feld, und die Zeit beginnt neu', () => {
    device(IPHONE, 5);
    holdKeyboard();
    vi.advanceTimersByTime(HANDOFF_MS - 100);
    holdKeyboard();
    expect(proxies()).toHaveLength(1);
    vi.advanceTimersByTime(HANDOFF_MS - 1);
    expect(keyboardHeld()).toBe(true);
  });

  it('am iPad wie am iPhone', () => {
    device(MAC_OR_IPAD, 5);
    holdKeyboard();
    expect(keyboardHeld()).toBe(true);
  });

  it.each([
    ['am Mac', MAC_OR_IPAD, 0],
    // Android öffnet die Tastatur auch kurz nach dem Antippen noch von selbst.
    ['unter Android', ANDROID, 5],
  ])('%s kein Umweg: Das Suchfeld bekommt den Fokus direkt', (_name, userAgent, touchPoints) => {
    device(userAgent, touchPoints);
    holdKeyboard();
    expect(proxies()).toHaveLength(0);
    expect(keyboardHeld()).toBe(false);
    takeKeyboard(field);
    expect(document.activeElement).toBe(field);
  });
});
