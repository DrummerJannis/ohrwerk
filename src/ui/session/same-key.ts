import { t } from '@/content/i18n';
import { chromaOf, LETTERS, midiToNote, pitchClassOf, type PitchClass } from '@/theory/pitch';

/**
 * Seltene Schreibweisen (D-174): eis, his, ces, fes und alle doppelten Vorzeichen. Sie sind
 * richtig (his in cis-Moll, fisis im übermäßigen H-Dur-Akkord), aber auf der Klaviatur nicht
 * sofort zu finden.
 */
export const RARE_PITCH_CLASSES: readonly PitchClass[] = [
  'E#',
  'B#',
  'Cb',
  'Fb',
  ...LETTERS.flatMap((letter) => [`${letter}##`, `${letter}bb`]),
];

/** Oktavzeichen hinter einem Tonnamen: hoch- oder tiefgestellte und normale Ziffern. */
const OCTAVE_MARK = /[0-9⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉^_]+$/u;

/**
 * Was in Lösungstexten zwischen Tonnamen steht: Leerraum, Satzzeichen, Gedankenstriche und
 * Akkordzeichen. Der Bindestrich gehört dazu nicht, so bleibt „Ces-Dur“ ein Tonartname.
 */
const BETWEEN = /[\s,;:.!?()[\]·|–—/+°=]+/u;

export interface SameKey {
  /** Die seltene Schreibweise, etwa his. */
  rare: PitchClass;
  /** Die übliche Schreibweise derselben Taste, etwa c. */
  plain: PitchClass;
}

/**
 * Seltene Tonnamen in angezeigten Texten und die Taste, auf der sie liegen (D-174): his → c,
 * fisis → g. `label` benennt eine Tonklasse wie in den Einstellungen (His, B♯ oder Si♯). Jede
 * Schreibweise kommt einmal vor, in der Reihenfolge, in der sie zuerst dasteht.
 */
export function sameKeys(texts: readonly string[], label: (pc: PitchClass) => string): SameKey[] {
  const rareByLabel = new Map(RARE_PITCH_CLASSES.map((pc) => [label(pc).toLowerCase(), pc]));
  const found: SameKey[] = [];
  for (const text of texts) {
    for (const word of text.split(BETWEEN)) {
      const rare = rareByLabel.get(word.replace(OCTAVE_MARK, '').toLowerCase());
      if (rare === undefined || found.some((f) => f.rare === rare)) continue;
      found.push({ rare, plain: pitchClassOf(midiToNote(60 + chromaOf(rare), 'common')) });
    }
  }
  return found;
}

/** „His ist die Taste C, Fisis die Taste G.“ – oder nichts, wenn kein seltener Name dasteht. */
export function sameKeyText(
  texts: readonly string[],
  label: (pc: PitchClass) => string,
): string | null {
  const found = sameKeys(texts, label);
  if (found.length === 0) return null;
  const parts = found.map((f, i) =>
    t(i === 0 ? 'session.sameKey' : 'session.sameKeyMore', {
      rare: label(f.rare),
      plain: label(f.plain),
    }),
  );
  return `${parts.join(', ')}.`;
}
