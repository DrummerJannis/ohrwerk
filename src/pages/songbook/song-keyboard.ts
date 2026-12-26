import { songKeyboardRange, type SongInKey } from '@/exercises/by-ear/songbook';
import { fitCore, melodyCore } from '@/ui/components/keyboard-core';

/**
 * Klaviatur im Liedtrainer: der Ausschnitt mit etwas Luft und der Kernbereich ohne Luft, alle Töne
 * des Liedes und die Oktave über dem Grundton (D-159). Bräuchte der Ausschnitt am Handy mehrere
 * Reihen, zeigt die Klaviatur nur den Kernbereich, meist in einer Reihe.
 */
export function songKeyboard(sk: SongInKey): {
  low: number;
  high: number;
  core: readonly [number, number];
} {
  const { low, high } = songKeyboardRange(sk);
  return { low, high, core: fitCore(melodyCore(sk.notes, sk.tonic), low, high) };
}
