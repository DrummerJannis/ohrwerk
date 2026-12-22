/**
 * Welche Toneinsätze die Klangplatte zeigen darf, ohne etwas von der Lösung zu verraten.
 *
 * Die Wellen sind gleich stark und sagen nichts über Tonhöhe oder Lautstärke. Sie zeigen aber,
 * wann und wie oft etwas einsetzt. Das darf keine Antwort sein:
 * - `none`: Rhythmus (Zeitpunkte sind die Lösung), Melodiediktat (der Rhythmus gehört zur
 *   Lösung), Tontechnik (A/B-Vergleich ohne Einzeltöne).
 * - `start`: nur eine Welle beim Anschlag. Bei Akkorden, Tonleitern, Harmonik und Mehrstimmigem
 *   würde die Zahl der Einsätze sonst verraten, ob es drei oder vier Töne (Dreiklang oder
 *   Septakkord) oder fünf oder sieben (Pentatonik oder Dur) sind.
 * - `notes`: jeder Einsatz. Bei Intervallen, Tonhöhe, Tonstufen, Nachspielen und Singen steht
 *   die Zahl der Töne fest oder ist ohnehin sichtbar.
 */
export type PlateWaves = 'notes' | 'start' | 'none';

const NONE = ['rhythm.', 'eng.', 'melody.dictation'];
const START = ['chord.', 'scale.identify', 'harmony.', 'poly.', 'byEar.chords'];

export function plateWaves(exercise: string): PlateWaves {
  if (NONE.some((prefix) => exercise.startsWith(prefix))) return 'none';
  if (START.some((prefix) => exercise.startsWith(prefix))) return 'start';
  return 'notes';
}

/**
 * Toneinsätze eines Abspielens: Töne, die (wie bei Akkord oder Strumming) dicht aufeinander
 * folgen, zählen als ein Einsatz.
 */
export function onsetTimes(notes: readonly { time: number }[], window = 0.04): number[] {
  const times = notes.map((n) => n.time).sort((a, b) => a - b);
  const out: number[] = [];
  let previous = Number.NEGATIVE_INFINITY;
  for (const time of times) {
    if (time - previous > window) out.push(time);
    previous = time;
  }
  return out;
}
