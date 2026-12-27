import type { Musical } from '@/audio/plan';
import { progressionMusical } from '@/audio/plan';
import { chordVoices, generateCadence } from '@/generators/cadence';
import type { Rng } from '@/generators/rng';
import { chromaOf, midiOf, nearestNote, type KeyRef } from '@/theory';

/**
 * Klänge zur festgelegten Tonart beim Heraushören (D-178): ein liegender Grundton zum Prüfen
 * und eine kurze Kadenz, die das Ohr auf die Tonart einstellt.
 */

/** Tiefster Grundton des Haltetons: G (MIDI 43). So liegt er unter fast jeder Melodie. */
const DRONE_LOW = 43;

/** Grundton und Quinte für „Grundton halten“, Grundton zwischen G und Fis. */
export function dronePitches(key: KeyRef): [number, number] {
  const tonic = DRONE_LOW + ((chromaOf(key.tonic) - (DRONE_LOW % 12) + 12) % 12);
  return [tonic, tonic + 7];
}

/** Die einfachste Kadenz der Tonart: I – IV – V – I, in Moll i – iv – V – i (mit Leitton). */
export function cadenceMusical(rng: Rng, key: KeyRef): Musical {
  const tonic = midiOf(nearestNote(key.tonic, 60.5));
  const cadence = generateCadence(rng, key, {
    pattern: key.mode === 'minor' ? 'i-iv-V-i' : 'I-IV-V-I',
    center: Math.max(tonic + 7, 55),
  });
  return progressionMusical(
    cadence.chords.map((chord) => ({
      pitches: chordVoices(chord).map(midiOf),
      beats: chord.beats,
    })),
  );
}
