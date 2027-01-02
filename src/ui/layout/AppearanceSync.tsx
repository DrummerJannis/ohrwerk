import { useEffect } from 'react';
import { useSettings } from '@/state/settings-store';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { applyAppearance } from '../theme/appearance';
import { useFontScale, watchSystemText } from '../theme/system-text';

/**
 * Hält Theme, Textgröße und Bewegungsmodus am <html>-Element aktuell. Die Textgröße folgt am
 * iPhone auch der Textgröße des Systems (D-183, system-text.ts).
 */
export function AppearanceSync() {
  const theme = useSettings((s) => s.theme);
  const fontScale = useFontScale();
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => watchSystemText(), []);

  useEffect(() => {
    applyAppearance(
      document.documentElement,
      { theme, fontScale, reduceMotion },
      { prefersDark, prefersReducedMotion },
    );
  }, [theme, fontScale, reduceMotion, prefersDark, prefersReducedMotion]);

  return null;
}
