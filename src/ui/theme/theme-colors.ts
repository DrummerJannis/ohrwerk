/** Dunkel oder hell, aus der Einstellung und der Systemvorgabe aufgelöst. */
export type ResolvedTheme = 'dark' | 'light';

/**
 * Farbe des Grunds je Theme, genau --canvas (D-181): für die Leiste von Safari, die Statusleiste,
 * die Leiste der installierten App am Mac, den Startbildschirm unter Android und die Startbilder am
 * iPhone (D-185). Ohne Abhängigkeiten, damit auch vite.config.ts sie liest. Tests halten sie mit
 * tokens.css und dem Skript im Kopf von index.html gleich.
 */
export const THEME_COLORS: Readonly<Record<ResolvedTheme, string>> = {
  dark: '#041b1d',
  light: '#ebf7f5',
};
