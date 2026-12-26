/**
 * Welches Lied? (D-153): was klingt und wo im Lied, ohne Lieder und Klänge. So können die
 * Einstellungen es speichern, ohne das Liederbuch zu laden.
 */

/** Die Stelle als Melodie, nur mit ihren Tönen (alle gleich lang) oder nur mit ihrem Rhythmus. */
export type SongWhichSound = 'melody' | 'pitches' | 'rhythm';
export const SONG_WHICH_SOUNDS: readonly SongWhichSound[] = ['melody', 'pitches', 'rhythm'];

/** Vom Anfang des Liedes oder mittendrin. */
export type SongWhichPlace = 'start' | 'middle';
export const SONG_WHICH_PLACES: readonly SongWhichPlace[] = ['start', 'middle'];
