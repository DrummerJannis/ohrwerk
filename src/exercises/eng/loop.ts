import type { Musical, MusicalNote } from '@/audio/plan';
import type { Rng } from '@/generators/rng';

/**
 * Begleit-Loop für das tontechnische Hören: zwei Takte Schlagzeug, Bass und E-Piano-Akkorde.
 * Deckt das ganze Spektrum ab (Bassdrum und Bass unten, Akkorde in der Mitte, Hi-Hat oben),
 * damit jedes EQ-Band etwas zu tun hat.
 */

/** Akkordfolgen als Stufen der Dur-Tonleiter (0 = I, 3 = IV, 4 = V, 5 = vi). */
const PROGRESSIONS: readonly (readonly number[])[] = [
  [0, 4, 5, 3],
  [5, 3, 0, 4],
  [0, 3, 4, 3],
  [0, 5, 3, 4],
];

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

function degreeMidi(tonic: number, degree: number): number {
  const octave = Math.floor(degree / 7);
  return tonic + 12 * octave + (MAJOR[degree - octave * 7] ?? 0);
}

/** Dreiklang auf einer Stufe in enger Lage um `center`. */
function triad(tonic: number, root: number, center: number): number[] {
  const tones = [root, root + 2, root + 4].map((d) => degreeMidi(tonic, d));
  return tones
    .map((p) => {
      let q = p;
      while (q < center - 6) q += 12;
      while (q >= center + 6) q -= 12;
      return q;
    })
    .sort((a, b) => a - b);
}

export interface MixLoop {
  music: Musical;
  tempo: number;
}

export const LOOP_BEATS = 8;

export interface LoopOptions {
  /**
   * Luftig: kurze Akkorde und Basstöne, keine Hi-Hat. Für Hall, damit die Fahne in den
   * Pausen zu hören ist.
   */
  sparse?: boolean;
}

/** Zufälliger Loop (Tonart, Tempo, Akkordfolge, kleine Varianten im Schlagzeug). */
export function mixLoop(rng: Rng, options: LoopOptions = {}): MixLoop {
  const sparse = options.sparse === true;
  const tempo = rng.int(92, 112);
  const tonic = 48 + rng.int(0, 11);
  const progression = rng.pick(PROGRESSIONS);
  const notes: MusicalNote[] = [];
  const push = (note: MusicalNote) => notes.push(note);

  // Schlagzeug: Bassdrum auf 1 und 3 (mit Variante), Snare auf 2 und 4, Hi-Hat in Achteln.
  const kickExtra = rng.chance(0.5) ? 2.5 : 3.5;
  for (const bar of [0, 4]) {
    for (const beat of [0, 2, kickExtra]) {
      push({
        beat: bar + beat,
        beats: 0.5,
        pitch: 60,
        voice: 'kick',
        vel: beat === 0 ? 0.95 : 0.8,
      });
    }
    for (const beat of [1, 3])
      push({ beat: bar + beat, beats: 0.5, pitch: 60, voice: 'snare', vel: 0.8 });
  }
  if (!sparse) {
    for (let i = 0; i < LOOP_BEATS * 2; i++) {
      push({ beat: i / 2, beats: 0.25, pitch: 60, voice: 'hihat', vel: i % 2 === 0 ? 0.6 : 0.4 });
    }
  }

  // Bass und Akkorde: ein Akkord je halben Takt.
  progression.forEach((degree, i) => {
    const beat = i * 2;
    let root = degreeMidi(tonic, degree);
    while (root > 47) root -= 12;
    while (root < 36) root += 12;
    push({ beat, beats: sparse ? 0.4 : 1.4, pitch: root, voice: 'bass', vel: 0.9 });
    const pickup = root + (rng.chance(0.5) ? 12 : 7);
    if (!sparse) push({ beat: beat + 1.5, beats: 0.45, pitch: pickup, voice: 'bass', vel: 0.7 });
    for (const pitch of triad(tonic, degree, 66)) {
      push({ beat, beats: sparse ? 0.35 : 1.8, pitch, voice: 'epiano', vel: sparse ? 0.7 : 0.55 });
    }
  });
  return { music: { notes, length: LOOP_BEATS }, tempo };
}
