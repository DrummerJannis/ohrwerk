import { useEffect } from 'react';
import { useSettings } from '@/state/settings-store';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { applyAppearance } from '../theme/appearance';

/** Hält Theme, Textgröße und Bewegungsmodus am <html>-Element aktuell. */
export function AppearanceSync() {
  const theme = useSettings((s) => s.theme);
  const fontScale = useSettings((s) => s.fontScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    applyAppearance(
      document.documentElement,
      { theme, fontScale, reduceMotion },
      { prefersDark, prefersReducedMotion },
    );
  }, [theme, fontScale, reduceMotion, prefersDark, prefersReducedMotion]);

  return null;
}
