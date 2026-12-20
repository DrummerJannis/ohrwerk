import type { PitchedVoice } from '@/audio/types';

/**
 * Abschnitt 6 „Meisterschaft“ (D-128): Wer einen Kurs abschließt, soll es wirklich können –
 * auf allen Klangfarben, in allen Lagen, schnell und mit fast keinen Fehlern.
 */

/** Alle gehaltenen und angeschlagenen Klangfarben der App (ohne Bass). */
export const ALL_TIMBRES: readonly PitchedVoice[] = ['piano', 'epiano', 'organ', 'sine', 'pad'];

/** Strengere Grenzen im Abschnitt Meisterschaft. */
export const MASTER_PASS = { lesson: 0.85, milestone: 0.9 } as const;

/** Die Meisterrunde am Ende eines Kurses: bestanden erst ab 95 %. */
export const FINAL_PASS = { lesson: 0.85, milestone: 0.95 } as const;
