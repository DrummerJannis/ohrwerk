/**
 * Echo (D-156): wie schwer die Phrasen sind und wie viel die Klaviatur verrät, ohne Klänge. So
 * können die Einstellungen es speichern, ohne die Logik zu laden. Die Band teilt sich Echo mit
 * „Improvisieren“ (Folge, Tonart, Tempo, Schlagzeug).
 */

/** Leicht: zwei, drei Töne in Vierteln. Mittel: mit Achteln. Schwer: mit Sprüngen und Synkopen. */
export type EchoLevel = 'easy' | 'medium' | 'hard';
export const ECHO_LEVELS: readonly EchoLevel[] = ['easy', 'medium', 'hard'];

/**
 * Was die Klaviatur zeigt: jede Taste der Vorlage, während sie klingt (dazu die Tönung), nur die
 * Tönung des Tonvorrats, oder nichts.
 */
export type EchoHelp = 'keys' | 'scale' | 'none';
export const ECHO_HELPS: readonly EchoHelp[] = ['keys', 'scale', 'none'];
