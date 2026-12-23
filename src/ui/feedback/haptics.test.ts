import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/state/settings-store';
import { haptic, IOS_TICKS, isAppleTouch, VIBRATION } from './haptics';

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

  it('macht am Computer nichts', () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');
    expect(() => {
      haptic('streak');
    }).not.toThrow();
  });
});
