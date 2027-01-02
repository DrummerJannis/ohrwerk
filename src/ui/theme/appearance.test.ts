import { describe, expect, it } from 'vitest';
import { applyAppearance, resolveTheme, THEME_COLORS } from './appearance';

describe('Darstellung', () => {
  it('löst „System“ anhand der Gerätevorgabe auf', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
  });

  it('setzt Attribute, Textgröße und Statusleistenfarbe', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
    const root = document.documentElement;

    applyAppearance(
      root,
      { theme: 'light', fontScale: 1.3, reduceMotion: false },
      {
        prefersDark: true,
        prefersReducedMotion: false,
      },
    );
    expect(root.dataset.theme).toBe('light');
    expect(root.dataset.motion).toBe('full');
    expect(root.style.getPropertyValue('--font-scale')).toBe('1.3');
    expect(meta.content).toBe(THEME_COLORS.light);

    applyAppearance(
      root,
      { theme: 'dark', fontScale: 1, reduceMotion: false },
      {
        prefersDark: false,
        prefersReducedMotion: true,
      },
    );
    expect(root.dataset.motion).toBe('reduced');
    meta.remove();
  });

  it('nimmt die Startbilder der installierten App in der Farbe der Darstellung (D-185)', () => {
    document.head.insertAdjacentHTML(
      'beforeend',
      '<link rel="apple-touch-startup-image" href="./launch/dark-1290x2796.png" />',
    );
    const link = document.head.querySelector('link[rel="apple-touch-startup-image"]');
    const root = document.documentElement;
    const system = { prefersDark: false, prefersReducedMotion: false };

    applyAppearance(root, { theme: 'light', fontScale: 1, reduceMotion: false }, system);
    expect(link?.getAttribute('href')).toBe('./launch/light-1290x2796.png');
    applyAppearance(root, { theme: 'dark', fontScale: 1, reduceMotion: false }, system);
    expect(link?.getAttribute('href')).toBe('./launch/dark-1290x2796.png');
    link?.remove();
  });
});
