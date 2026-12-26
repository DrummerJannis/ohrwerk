/**
 * Intervall im Lied (D-150): die Auswahl der Intervalle, ohne Lieder und Klänge. So können die
 * Einstellungen sie speichern, ohne das Liederbuch zu laden.
 */

/** Sekunden und Terzen, dazu Quarte und Quinte, dazu Sexten, kleine Septime und Oktave. */
export type SongIntervalLevel = 'third' | 'fifth' | 'octave';
export const SONG_INTERVAL_LEVELS: readonly SongIntervalLevel[] = ['third', 'fifth', 'octave'];
