/**
 * Liederbuch (D-139): was vom Fortschritt eines Liedes zählt, ohne Lieder und Klänge. So kann die
 * Datenbank damit rechnen (Auffrischen, D-143), ohne das ganze Liederbuch zu laden.
 */

/** „Am Stück“ zählt als auswendig mit höchstens so vielen Fehlern und Hilfen (ein Vertipper). */
export const CLEAN_MAX = 1;

/** Was vom Fortschritt eines Liedes zählt (so liegt er auch in der Datenbank). */
export interface SongProgress {
  foundAt: number | null;
  best: Readonly<Record<string, number>>;
  resume: { key: string; section: number } | null;
}

/** Tonarten, in denen ein Lied auswendig sitzt. */
export function cleanKeys(progress: SongProgress | undefined): string[] {
  if (!progress) return [];
  return Object.entries(progress.best)
    .filter(([, mistakes]) => mistakes <= CLEAN_MAX)
    .map(([key]) => key);
}

/** Singen im Lied (D-152): nachsingen (die Zeile klingt vorher) oder aus dem Kopf. */
export type SongSingMode = 'echo' | 'memory';

export const SONG_SING_MODES: readonly SongSingMode[] = ['echo', 'memory'];
