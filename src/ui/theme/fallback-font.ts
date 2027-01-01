/**
 * Inter ist die Ersatzschrift für Geräte ohne Apples Systemschrift (D-180). Das Schriftpaket teilt
 * sie in Teile nach Zeichen; der Browser lädt nur die Teile, deren Zeichen eine Seite zeigt. Die App
 * braucht Latein, die Extra-Zeichen (Hoch- und Tiefzahlen wie in V⁷ oder I⁶₄, Pfeile), Griechisch
 * (Δ für maj7) und Vietnamesisch (Đ für die Doppeldominante). Diese Teile speichert der Service
 * Worker vorab, damit die App schon nach dem ersten Besuch auf jedem Gerät offline läuft.
 *
 * Die Teile hier zeigt keine Seite. Sie bleiben aus dem Vorab-Speicher, und Apple-Geräte laden nichts
 * Überflüssiges. Ein Test prüft, dass kein Zeichen der App einen dieser Teile braucht.
 */
export const INTER_SKIPPED_SUBSETS = [
  'cyrillic',
  'cyrillic-ext',
  'greek-ext',
  'latin-ext',
] as const;

/** Dateimuster der ausgelassenen Teile im Build, etwa `inter-latin-ext-opsz-normal-….woff2`. */
export function isSkippedInterFile(fileName: string): boolean {
  return INTER_SKIPPED_SUBSETS.some((subset) => fileName.startsWith(`inter-${subset}-opsz-`));
}
