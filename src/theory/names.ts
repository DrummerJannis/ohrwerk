import { parseNote, parsePitchClass, type Letter, type NoteName, type PitchClass } from './pitch';

/** Benennung absoluter Töne. Solmisation = feste Silben (do = C). */
export type NoteNaming = 'de' | 'intl' | 'solfege';
/** Oktavschreibweise: deutsch (c¹) oder wissenschaftlich (C4). */
export type OctaveNotation = 'helmholtz' | 'scientific';

export interface NoteNameOptions {
  naming: NoteNaming;
  octaves: OctaveNotation;
}

const SOLFEGE: Record<Letter, string> = {
  C: 'Do',
  D: 'Re',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
};

const INTL_ACC: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

/** Deutscher Tonname: C, Cis, Ces, Es, As, H, B (= Hb), Heses, His … */
export function germanPitchClass(letter: Letter, alt: number): string {
  if (letter === 'B') {
    if (alt === 0) return 'H';
    if (alt === -1) return 'B';
    if (alt === -2) return 'Heses';
    return 'H' + 'is'.repeat(alt);
  }
  if (alt >= 0) return letter + 'is'.repeat(alt);
  // E und A: „Es“, „As“ statt „Ees“, „Aes“.
  if (letter === 'E' || letter === 'A') return letter + 's' + 'es'.repeat(-alt - 1);
  return letter + 'es'.repeat(-alt);
}

export function pitchClassLabel(pc: PitchClass, naming: NoteNaming): string {
  const { letter, alt } = parsePitchClass(pc);
  switch (naming) {
    case 'de':
      return germanPitchClass(letter, alt);
    case 'intl':
      return letter + (INTL_ACC[alt] ?? '');
    case 'solfege':
      return SOLFEGE[letter] + (INTL_ACC[alt] ?? '');
  }
}

const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const SUBSCRIPT = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

/**
 * Ton mit Oktave.
 * Deutsch (Helmholtz): C₁ (Kontra), C (große), c (kleine), c¹, c² …
 * Wissenschaftlich: C4 = c¹. Solmisation nutzt immer Ziffern (Do4).
 */
export function noteLabel(note: NoteName, options: NoteNameOptions): string {
  const { pc, oct } = parseNote(note);
  const name = pitchClassLabel(pc, options.naming);
  if (options.octaves === 'scientific' || options.naming === 'solfege') return `${name}${oct}`;

  if (oct >= 3) {
    const lower = name.charAt(0).toLowerCase() + name.slice(1);
    const mark = oct - 3;
    return mark === 0 ? lower : lower + (SUPERSCRIPT[mark] ?? `^${mark}`);
  }
  const mark = 2 - oct;
  return mark === 0 ? name : name + (SUBSCRIPT[mark] ?? `_${mark}`);
}
