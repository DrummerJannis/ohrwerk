/**
 * Stufen im Lied (D-145): die Auswahl der Stufen, ohne Lieder und Klänge. So können die
 * Einstellungen sie speichern, ohne das Liederbuch zu laden.
 */

/** „1 3 5“: Grundton, Terz und Quinte. „1–5“: die ersten fünf Stufen. „1–7“: alle sieben. */
export type SongDegreesLevel = 'triad' | 'five' | 'all';
export const SONG_DEGREES_LEVELS: readonly SongDegreesLevel[] = ['triad', 'five', 'all'];
