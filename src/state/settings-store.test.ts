import { beforeEach, describe, expect, it } from 'vitest';
import {
  clampFontScale,
  DEFAULT_SETTINGS,
  sanitizeSettings,
  SETTINGS_STORAGE_KEY,
  useSettings,
} from './settings-store';

describe('Einstellungen', () => {
  beforeEach(() => {
    useSettings.getState().resetAppearance();
  });

  it('startet mit dunklem Theme', () => {
    expect(useSettings.getState().theme).toBe('dark');
  });

  it('speichert Änderungen in localStorage', () => {
    useSettings.getState().setTheme('light');
    useSettings.getState().setFontScale(1.2);
    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}') as {
      state: unknown;
    };
    expect(stored.state).toEqual({ theme: 'light', fontScale: 1.2, reduceMotion: false });
  });

  it('rastet die Textgröße ein und begrenzt sie', () => {
    expect(clampFontScale(1.234)).toBe(1.2);
    expect(clampFontScale(3)).toBe(1.5);
    expect(clampFontScale(0.2)).toBe(1);
    expect(clampFontScale(Number.NaN)).toBe(1);
  });

  it('verwirft ungültige gespeicherte Werte', () => {
    expect(sanitizeSettings({ theme: 'pink', fontScale: '2', reduceMotion: 1 })).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ theme: 'system', fontScale: 1.4, reduceMotion: true })).toEqual({
      theme: 'system',
      fontScale: 1.4,
      reduceMotion: true,
    });
  });

  it('setzt die Darstellung zurück', () => {
    useSettings.getState().setTheme('system');
    useSettings.getState().setReduceMotion(true);
    useSettings.getState().resetAppearance();
    const { theme, fontScale, reduceMotion } = useSettings.getState();
    expect({ theme, fontScale, reduceMotion }).toEqual(DEFAULT_SETTINGS);
  });
});
