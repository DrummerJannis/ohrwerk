import { chordType, type ChordTypeId } from './chords';
import { scaleDegreeOf } from './degrees';
import { diatonicChords, type KeyRef } from './keys';
import { chromaOf, parsePitchClass, type PitchClass } from './pitch';

/** Harmonische Analyse: Stufentheorie (römische Ziffern) oder Funktionstheorie. */
export type HarmonySystem = 'roman' | 'functions';

export interface ChordRef {
  root: PitchClass;
  type: ChordTypeId;
  /** 0 = Grundstellung. */
  inversion?: number;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;
const SIGN: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

const ROMAN_SUFFIX: Partial<Record<ChordTypeId, string>> = {
  verm: '°',
  uebm: '+',
  sus2: 'sus2',
  sus4: 'sus4',
  maj7: 'maj⁷',
  dom7: '⁷',
  m7: '⁷',
  m7b5: 'ø⁷',
  dim7: '°⁷',
  mMaj7: 'maj⁷',
  '7sus4': '⁷sus4',
  maj7s5: '+maj⁷',
  '6': 'add6',
  m6: 'add6',
  add9: 'add9',
  '9': '⁹',
  maj9: 'maj⁹',
  m9: '⁹',
  '11': '¹¹',
  m11: '¹¹',
  '13': '¹³',
  '7b9': '⁷♭9',
  '7s9': '⁷♯9',
  '7s11': '⁷♯11',
  '7b13': '⁷♭13',
  '7alt': '⁷alt',
};

const TRIAD_FIGURES = ['', '⁶', '⁶₄'];
const SEVENTH_FIGURES = ['⁷', '⁶₅', '⁴₃', '²'];

/** Stufe des Akkordgrundtons. In Moll zählt der Leitton (♯7) als leitereigen. */
function rootDegree(key: KeyRef, root: PitchClass): { degree: number; alteration: number } {
  const d = scaleDegreeOf(key, root, true);
  if (key.mode === 'minor' && d.degree === 7 && d.alteration === 1)
    return { degree: 7, alteration: 0 };
  return d;
}

/** Römische Ziffer, z. B. 'V⁷', 'ii⁶', '♭VI', 'viiø⁷', 'V⁶₅'. */
export function romanNumeral(key: KeyRef, chord: ChordRef): string {
  const t = chordType(chord.type);
  const { degree, alteration } = rootDegree(key, chord.root);
  const base = ROMAN[degree - 1] ?? '?';
  const lower = t.quality === 'minor' || t.quality === 'diminished';
  const numeral = `${SIGN[alteration] ?? ''}${lower ? base.toLowerCase() : base}`;
  const inversion = chord.inversion ?? 0;
  const suffix = ROMAN_SUFFIX[chord.type] ?? '';

  if (inversion === 0) return numeral + suffix;
  if (t.intervals.length === 3) return numeral + suffix + (TRIAD_FIGURES[inversion] ?? '');
  if (suffix.includes('⁷')) return numeral + suffix.replace('⁷', SEVENTH_FIGURES[inversion] ?? '');
  return `${numeral}${suffix}/${String(inversion)}`;
}

function isDominantType(type: ChordTypeId): boolean {
  return ['dur', 'dom7', '9', '7b9', '7s9', '7b13', '7alt', '13'].includes(type);
}

function dominantSuffix(type: ChordTypeId): string {
  switch (type) {
    case 'dom7':
      return '⁷';
    case '9':
      return '⁹';
    case '7b9':
      return '⁷⁻⁹';
    case '13':
      return '¹³';
    case 'dur':
      return '';
    default:
      return '⁷';
  }
}

/**
 * Funktionstheoretische Bezeichnung (Grundlagen): T, S, D, Tp, Sp, Dp, t, s, d, tP, sP, dP,
 * D⁷, DD, (D), sN, verkürzte Dominante Đ⁷ / Đ⁹. Gibt null zurück, wenn keine Deutung passt.
 */
export function functionLabel(key: KeyRef, chord: ChordRef): string | null {
  const t = chordType(chord.type);
  const { degree, alteration } = rootDegree(key, chord.root);
  const isMajor = t.quality === 'major';
  const isMinor = t.quality === 'minor';
  const rootChroma = chromaOf(chord.root);
  const tonicChroma = chromaOf(key.tonic);
  const steps = (rootChroma - tonicChroma + 12) % 12;

  // Verkürzte Dominante: verminderter Akkord auf dem Leitton.
  if (steps === 11 && t.quality === 'diminished') {
    if (chord.type === 'dim7') return 'Đ⁹';
    return 'Đ⁷';
  }
  // Neapolitaner: Dur-Akkord auf der tiefalterierten 2. Stufe.
  if (steps === 1 && isMajor && chord.type === 'dur') return 'sN';

  if (key.mode === 'major') {
    if (alteration === 0) {
      if (degree === 1 && isMajor) return 'T';
      if (degree === 4 && isMajor) return chord.type === '6' ? 'S⁶' : 'S';
      if (degree === 5 && isMajor) return `D${dominantSuffix(chord.type)}`;
      if (degree === 6 && isMinor) return 'Tp';
      if (degree === 2 && isMinor) return 'Sp';
      if (degree === 3 && isMinor) return 'Dp';
      if (degree === 1 && isMinor) return 't';
      if (degree === 4 && isMinor) return 's';
      if (degree === 5 && isMinor) return 'd';
      if (degree === 2 && isDominantType(chord.type)) return `DD${dominantSuffix(chord.type)}`;
    }
    if (alteration === -1 && isMajor) {
      if (degree === 3) return 'tP';
      if (degree === 6) return 'sP';
      if (degree === 7) return 'dP';
    }
  } else {
    if (alteration === 0) {
      if (degree === 1 && isMinor) return 't';
      if (degree === 4 && isMinor) return 's';
      if (degree === 5 && isMinor) return 'd';
      if (degree === 1 && isMajor) return 'T';
      if (degree === 4 && isMajor) return 'S';
      if (degree === 5 && isMajor) return `D${dominantSuffix(chord.type)}`;
      if (degree === 3 && isMajor) return 'tP';
      if (degree === 6 && isMajor) return 'sP';
      if (degree === 7 && isMajor) return 'dP';
      if (degree === 2 && t.quality === 'diminished') return 's⁶';
      if (degree === 2 && isDominantType(chord.type)) return `DD${dominantSuffix(chord.type)}`;
    }
  }

  // Zwischendominante: Dur-/Dominantakkord eine Quinte über einem leitereigenen Akkord.
  if (isDominantType(chord.type)) {
    const targetChroma = (rootChroma + 5) % 12;
    const diatonic = diatonicChords(key);
    const target = diatonic.find((c) => chromaOf(c.root) === targetChroma && c.type !== 'verm');
    if (target && target.degree !== 1) return `(D${dominantSuffix(chord.type)})`;
  }
  return null;
}

/** Bezeichnung im gewählten System; Funktionstheorie fällt auf Stufen zurück, wenn nichts passt. */
export function harmonyLabel(key: KeyRef, chord: ChordRef, system: HarmonySystem): string {
  if (system === 'functions') return functionLabel(key, chord) ?? romanNumeral(key, chord);
  return romanNumeral(key, chord);
}

/** Hilfsfunktion für Tests und Generatoren. */
export function sameChord(a: ChordRef, b: ChordRef): boolean {
  return parsePitchClass(a.root).pc === parsePitchClass(b.root).pc && a.type === b.type;
}
