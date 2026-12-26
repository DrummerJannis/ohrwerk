/**
 * Falscher Ton (D-144): die beiden Stufen, ohne Lieder und Klänge. So können die Einstellungen
 * sie speichern, ohne das Liederbuch zu laden.
 */

/** „Deutlich“: ein Ton außerhalb der Tonart. „Fein“: der Nachbarton aus der Tonleiter. */
export type WrongNoteLevel = 'clear' | 'subtle';
export const WRONG_NOTE_LEVELS: readonly WrongNoteLevel[] = ['clear', 'subtle'];
