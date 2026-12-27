import { Note } from 'tonal';
import type { Rng } from '@/generators/rng';
import {
  LETTERS,
  midiOrNull,
  parseNote,
  parsePitchClass,
  type NoteName,
  type PitchClass,
} from '@/theory/pitch';

/** Gemeinsame Helfer der Musiklehre-Übungen mit gespellten Tönen. */

const ACCIDENTAL: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };

/** Ton aus Buchstabe, Vorzeichen und Oktave, z. B. ('F', 1, 4) → 'F#4'. */
export function spell(letter: string, alt: number, oct: number): NoteName {
  return `${letter}${ACCIDENTAL[alt] ?? ''}${String(oct)}`;
}

/**
 * Zufälliger gespellter Ton im Bereich [low, high] (MIDI). `maxAlt` begrenzt die Vorzeichen;
 * ohne Vorzeichen (Stammton) ist der häufigste Fall.
 */
export function randomSpelled(rng: Rng, low: number, high: number, maxAlt: 0 | 1 | 2): NoteName {
  const candidates: NoteName[] = [];
  const weights: number[] = [];
  for (let oct = Math.floor(low / 12) - 2; oct <= Math.floor(high / 12); oct++) {
    for (const letter of LETTERS) {
      for (let alt = -maxAlt; alt <= maxAlt; alt++) {
        const name = spell(letter, alt, oct);
        const midi = midiOrNull(name);
        if (midi === null || midi < low || midi > high) continue;
        candidates.push(name);
        weights.push(alt === 0 ? 3 : Math.abs(alt) === 1 ? 1.5 : 0.3);
      }
    }
  }
  return rng.weighted(candidates, weights);
}

/** Größte Vorzeichenzahl (Betrag) unter den Tönen. */
export function maxAccidentals(names: readonly NoteName[]): number {
  return names.reduce((max, n) => Math.max(max, Math.abs(parseNote(n).alt)), 0);
}

/**
 * Antwortmöglichkeiten für „Welcher Ton …?“: die richtige Tonklasse, derselbe Buchstabe mit
 * anderem Vorzeichen und die enharmonische Verwechslung. Immer vier, gemischt.
 */
export function pitchClassOptions(correct: PitchClass, rng: Rng): PitchClass[] {
  const { letter, alt } = parsePitchClass(correct);
  const pcOf = (l: string, a: number) => spell(l, a, 4).replace(/\d+$/, '');
  const options = new Set<PitchClass>([pcOf(letter, alt)]);
  const enharmonic = Note.enharmonic(pcOf(letter, alt));
  if (enharmonic && enharmonic !== pcOf(letter, alt)) options.add(enharmonic);
  for (const shift of rng.shuffle([-1, 1, -2, 2])) {
    if (options.size >= 4) break;
    const a = alt + shift;
    if (Math.abs(a) <= 2) options.add(pcOf(letter, a));
  }
  // Notfalls Nachbarbuchstaben mit gleichem Vorzeichen.
  const index = LETTERS.indexOf(letter);
  for (const step of [1, -1, 2, -2]) {
    if (options.size >= 4) break;
    const other = LETTERS[(index + step + 7) % 7];
    if (other) options.add(pcOf(other, alt));
  }
  return rng.shuffle([...options].slice(0, 4));
}

/** Gleiche Tonklasse (auch enharmonisch verschieden geschrieben)? */
export function sameSpelling(a: PitchClass, b: PitchClass): boolean {
  return parsePitchClass(a).pc === parsePitchClass(b).pc;
}
