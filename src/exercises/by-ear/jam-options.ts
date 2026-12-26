/**
 * Improvisieren (D-155): was die Begleitung spielt und wie viel die Klaviatur verrät, ohne Klänge.
 * So können die Einstellungen es speichern, ohne die Logik zu laden.
 */

/** Die Akkordfolge der Begleitung. */
export type JamStyle = 'pop' | 'cadence' | 'minor' | 'blues';
export const JAM_STYLES: readonly JamStyle[] = ['pop', 'cadence', 'minor', 'blues'];

/**
 * Die Tonart als Dur-Grundton. Die Moll-Folge spielt in der Paralleltonart (C → a-Moll): So hat
 * jede Wahl dieselben Vorzeichen, gleich welche Folge.
 */
export type JamKey = 'C' | 'G' | 'F' | 'D' | 'Bb' | 'Eb';
export const JAM_KEYS: readonly JamKey[] = ['C', 'G', 'F', 'D', 'Bb', 'Eb'];

/** Ruhig, mittel oder flott. */
export type JamTempo = 'calm' | 'medium' | 'lively';
export const JAM_TEMPOS: readonly JamTempo[] = ['calm', 'medium', 'lively'];

/**
 * Was die Klaviatur zeigt: den Tonvorrat (Pentatonik, beim Blues die Blues-Tonleiter), dazu die
 * Töne des gerade klingenden Akkords, oder nichts.
 */
export type JamHelp = 'scale' | 'chord' | 'none';
export const JAM_HELPS: readonly JamHelp[] = ['chord', 'scale', 'none'];
