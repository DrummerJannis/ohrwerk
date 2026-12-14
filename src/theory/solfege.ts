import { chromaOf, type PitchClass } from './pitch';
import { intervalFromTonic } from './degrees';
import { relativeKey, type KeyRef } from './keys';

/** Moll do-basiert (do = Grundton, Stufen 1, ♭3, ♭6, ♭7) oder la-basiert (la = Grundton). */
export type MinorSolfege = 'do' | 'la';

/** Chromatische Silben der relativen Solmisation, nach Intervall vom Grundton. */
const BY_INTERVAL: Record<string, string> = {
  '1P': 'do',
  '1A': 'di',
  '2m': 'ra',
  '2M': 're',
  '2A': 'ri',
  '3m': 'me',
  '3M': 'mi',
  '4P': 'fa',
  '4A': 'fi',
  '5d': 'se',
  '5P': 'sol',
  '5A': 'si',
  '6m': 'le',
  '6M': 'la',
  '6A': 'li',
  '7m': 'te',
  '7M': 'ti',
};

/** Rückfall für seltene Schreibweisen (z. B. verminderte Septime): nach Halbtönen. */
const BY_CHROMA = [
  'do',
  'ra',
  're',
  'me',
  'mi',
  'fa',
  'fi',
  'sol',
  'le',
  'la',
  'te',
  'ti',
] as const;

/** Silbe in Dur-Logik relativ zu `tonic`. */
function syllableFrom(tonic: KeyRef, pc: PitchClass): string {
  const iv = intervalFromTonic(tonic, pc);
  const known = BY_INTERVAL[iv];
  if (known !== undefined) return known;
  const steps = (chromaOf(pc) - chromaOf(tonic.tonic) + 12) % 12;
  return BY_CHROMA[steps] ?? 'do';
}

/**
 * Relative Solmisation (bewegliches do) für eine Tonklasse in einer Tonart.
 * Standard ist do-basiertes Moll: c-Moll → c = do, es = me, as = le, b = te.
 */
export function solfegeSyllable(key: KeyRef, pc: PitchClass, minor: MinorSolfege = 'do'): string {
  if (key.mode === 'minor' && minor === 'la') return syllableFrom(relativeKey(key), pc);
  return syllableFrom(key, pc);
}

/** Die sieben Silben der Tonleiter einer Tonart. */
export const DIATONIC_SYLLABLES = {
  major: ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'],
  minorDo: ['do', 're', 'me', 'fa', 'sol', 'le', 'te'],
  minorLa: ['la', 'ti', 'do', 're', 'mi', 'fa', 'sol'],
} as const;
