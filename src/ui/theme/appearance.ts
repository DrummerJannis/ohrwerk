import type { Settings, ThemePreference } from '@/state/settings-store';

export type ResolvedTheme = 'dark' | 'light';

/**
 * Farbe der Browser-/Statusleiste je Theme: genau --canvas (D-181), damit Safari, die Leiste der
 * installierten App am Mac und der Startbildschirm unter Android nahtlos in den Grund übergehen.
 * Ein Test hält sie mit tokens.css gleich; index.html und vite.config.ts tragen dieselben Werte.
 */
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: '#041b1d',
  light: '#ebf7f5',
};

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

export interface SystemPreferences {
  prefersDark: boolean;
  prefersReducedMotion: boolean;
}

/** Setzt Theme, Textgröße und Bewegungsmodus am Wurzelelement. */
export function applyAppearance(
  root: HTMLElement,
  settings: Pick<Settings, 'theme' | 'fontScale' | 'reduceMotion'>,
  system: SystemPreferences,
): ResolvedTheme {
  const theme = resolveTheme(settings.theme, system.prefersDark);
  root.dataset.theme = theme;
  root.dataset.motion = settings.reduceMotion || system.prefersReducedMotion ? 'reduced' : 'full';
  root.style.setProperty('--font-scale', String(settings.fontScale));

  const meta = root.ownerDocument.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[theme];
  return theme;
}
