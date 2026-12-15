import { progressionMusical, sequenceMusical, type Musical } from '@/audio/plan';
import { joinMusical } from '../shared';

/**
 * Gemeinsames für das mehrstimmige Hören (Phase 11): Stimmen werden als Leiterstufen
 * einer Dur-Tonleiter gerechnet (0 = Grundton, 7 = Oktave darüber), damit Schritte und
 * Zusammenklänge immer leitereigen bleiben.
 */

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11] as const;

/** MIDI-Ton der Leiterstufe `step` über dem Grundton `tonic` (negativ = darunter). */
export function stepMidi(tonic: number, step: number): number {
  const octave = Math.floor(step / 7);
  const index = step - octave * 7;
  return tonic + 12 * octave + (MAJOR_STEPS[index] ?? 0);
}

/** Ist `step` ein Ton des leitereigenen Dreiklangs auf Stufe `root`? */
export function isChordTone(root: number, step: number): boolean {
  const rel = (((step - root) % 7) + 7) % 7;
  return rel === 0 || rel === 2 || rel === 4;
}

/** Zwei Zusammenklänge nacheinander, je `beats` Schläge. */
export function twoChords(first: readonly number[], second: readonly number[], beats = 2): Musical {
  return progressionMusical([
    { pitches: first, beats },
    { pitches: second, beats },
  ]);
}

/** Nach der Antwort: erst der Satz, dann eine Stimme allein (zum Nachhören). */
export function withVoiceAlone(main: Musical, line: readonly number[]): Musical {
  return joinMusical([main, sequenceMusical(line, 1)], 1);
}

/** Probiert `make` bis zu `tries`-mal; danach gilt das Ersatzergebnis. */
export function retry<T>(tries: number, make: () => T | null, fallback: () => T): T {
  for (let i = 0; i < tries; i++) {
    const result = make();
    if (result !== null) return result;
  }
  return fallback();
}
