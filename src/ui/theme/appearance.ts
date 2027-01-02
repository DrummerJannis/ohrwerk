import type { Settings, ThemePreference } from '@/state/settings-store';
import { launchHref } from './launch-screens';
import { THEME_COLORS, type ResolvedTheme } from './theme-colors';

export { THEME_COLORS, type ResolvedTheme };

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
  // Startbilder der installierten App in derselben Farbe (D-185), wie im Skript in index.html.
  for (const link of root.ownerDocument.querySelectorAll<HTMLLinkElement>(
    'link[rel="apple-touch-startup-image"]',
  )) {
    const href = link.getAttribute('href');
    if (href) link.setAttribute('href', launchHref(href, theme));
  }
  return theme;
}
