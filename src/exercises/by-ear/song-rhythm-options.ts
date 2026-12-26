/** Rhythmus im Lied (D-147): was beim Klopfen klingt und in welchem Tempo. */

/** Nur der Puls (der Rhythmus kommt aus dem Kopf) oder auch die Melodie (zum Mitklopfen). */
export type SongRhythmSound = 'pulse' | 'melody';
export const SONG_RHYTHM_SOUNDS: readonly SongRhythmSound[] = ['pulse', 'melody'];

/** Wie im Lied oder langsamer (drei Viertel des Liedtempos). */
export type SongRhythmTempo = 'song' | 'slower';
export const SONG_RHYTHM_TEMPOS: readonly SongRhythmTempo[] = ['song', 'slower'];
