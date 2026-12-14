import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'dark' | 'light' | 'system';

/**
 * Einstellungen liegen in localStorage (nicht in IndexedDB), weil Farbschema und
 * Textgröße schon vor dem ersten Rendern gebraucht werden (siehe index.html, D-020).
 */
export interface Settings {
  theme: ThemePreference;
  /** Faktor für die Textgröße, 1 = 100 %. */
  fontScale: number;
  /** Animationen abschalten. Wenn false, gilt die Systemvorgabe. */
  reduceMotion: boolean;
}

export const SETTINGS_STORAGE_KEY = 'ohrwerk.settings';
export const SETTINGS_VERSION = 1;

export const FONT_SCALE = { min: 1, max: 1.5, step: 0.1 } as const;

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  fontScale: 1,
  reduceMotion: false,
};

interface SettingsActions {
  setTheme: (theme: ThemePreference) => void;
  setFontScale: (scale: number) => void;
  setReduceMotion: (reduce: boolean) => void;
  resetAppearance: () => void;
}

export function clampFontScale(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_SETTINGS.fontScale;
  const stepped = Math.round(scale / FONT_SCALE.step) * FONT_SCALE.step;
  return Math.min(FONT_SCALE.max, Math.max(FONT_SCALE.min, Number(stepped.toFixed(2))));
}

/** Übernimmt nur gültige Werte aus gespeicherten (evtl. älteren oder kaputten) Daten. */
export function sanitizeSettings(raw: unknown): Settings {
  const input =
    typeof raw === 'object' && raw !== null
      ? (raw as Partial<Record<keyof Settings, unknown>>)
      : {};
  const theme =
    input.theme === 'dark' || input.theme === 'light' || input.theme === 'system'
      ? input.theme
      : DEFAULT_SETTINGS.theme;
  return {
    theme,
    fontScale:
      typeof input.fontScale === 'number'
        ? clampFontScale(input.fontScale)
        : DEFAULT_SETTINGS.fontScale,
    reduceMotion:
      typeof input.reduceMotion === 'boolean' ? input.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
  };
}

export const useSettings = create<Settings & SettingsActions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => set({ theme }),
      setFontScale: (scale) => set({ fontScale: clampFontScale(scale) }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      resetAppearance: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ theme, fontScale, reduceMotion }): Settings => ({
        theme,
        fontScale,
        reduceMotion,
      }),
      migrate: (persisted) => sanitizeSettings(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
