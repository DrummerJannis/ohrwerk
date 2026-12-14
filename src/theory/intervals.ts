import { Interval } from 'tonal';
import { midiOf, transpose, type NoteName } from './pitch';

/** Kennung eines Hör-Intervalls nach Halbtönen, 0 (Prime) bis 24 (Doppeloktave). */
export type IntervalId =
  | 'r1'
  | 'k2'
  | 'g2'
  | 'k3'
  | 'g3'
  | 'r4'
  | 'tt'
  | 'r5'
  | 'k6'
  | 'g6'
  | 'k7'
  | 'g7'
  | 'r8'
  | 'k9'
  | 'g9'
  | 'k10'
  | 'g10'
  | 'r11'
  | 'tt11'
  | 'r12'
  | 'k13'
  | 'g13'
  | 'k14'
  | 'g14'
  | 'r15';

export type IntervalDirection = 'up' | 'down' | 'harmonic';
export type IntervalNameStyle = 'long' | 'short';

export interface IntervalDef {
  id: IntervalId;
  semitones: number;
  /** Übliche Schreibweise in tonal-Notation, z. B. '3m'. */
  spelling: string;
  /** Weitere korrekte Schreibweisen (z. B. Tritonus als verminderte Quinte). */
  altSpellings: readonly string[];
  long: string;
  short: string;
}

const NUMBER_NAMES = [
  '',
  'Prime',
  'Sekunde',
  'Terz',
  'Quarte',
  'Quinte',
  'Sexte',
  'Septime',
  'Oktave',
  'None',
  'Dezime',
  'Undezime',
  'Duodezime',
  'Tredezime',
  'Quartdezime',
  'Doppeloktave',
] as const;

const QUALITY_LONG: Record<string, string> = {
  P: 'reine',
  M: 'große',
  m: 'kleine',
  A: 'übermäßige',
  d: 'verminderte',
  AA: 'doppelt übermäßige',
  dd: 'doppelt verminderte',
};

const QUALITY_SHORT: Record<string, string> = {
  P: 'r',
  M: 'gr',
  m: 'k',
  A: 'üb',
  d: 'v',
  AA: 'düb',
  dd: 'dv',
};

function def(
  id: IntervalId,
  semitones: number,
  spelling: string,
  long: string,
  short: string,
  altSpellings: readonly string[] = [],
): IntervalDef {
  return { id, semitones, spelling, altSpellings, long, short };
}

/** Die 25 Hör-Intervalle von der Prime bis zur Doppeloktave, nach Halbtönen sortiert. */
export const INTERVALS: readonly IntervalDef[] = [
  def('r1', 0, '1P', 'Prime', 'r1'),
  def('k2', 1, '2m', 'kleine Sekunde', 'k2'),
  def('g2', 2, '2M', 'große Sekunde', 'gr2'),
  def('k3', 3, '3m', 'kleine Terz', 'k3'),
  def('g3', 4, '3M', 'große Terz', 'gr3'),
  def('r4', 5, '4P', 'reine Quarte', 'r4'),
  def('tt', 6, '4A', 'Tritonus', 'TT', ['5d']),
  def('r5', 7, '5P', 'reine Quinte', 'r5'),
  def('k6', 8, '6m', 'kleine Sexte', 'k6'),
  def('g6', 9, '6M', 'große Sexte', 'gr6'),
  def('k7', 10, '7m', 'kleine Septime', 'k7'),
  def('g7', 11, '7M', 'große Septime', 'gr7'),
  def('r8', 12, '8P', 'Oktave', 'r8'),
  def('k9', 13, '9m', 'kleine None', 'k9'),
  def('g9', 14, '9M', 'große None', 'gr9'),
  def('k10', 15, '10m', 'kleine Dezime', 'k10'),
  def('g10', 16, '10M', 'große Dezime', 'gr10'),
  def('r11', 17, '11P', 'reine Undezime', 'r11'),
  def('tt11', 18, '11A', 'Oktave + Tritonus', 'TT+8', ['12d']),
  def('r12', 19, '12P', 'reine Duodezime', 'r12'),
  def('k13', 20, '13m', 'kleine Tredezime', 'k13'),
  def('g13', 21, '13M', 'große Tredezime', 'gr13'),
  def('k14', 22, '14m', 'kleine Quartdezime', 'k14'),
  def('g14', 23, '14M', 'große Quartdezime', 'gr14'),
  def('r15', 24, '15P', 'Doppeloktave', 'r15'),
];

/** Die 13 Intervalle innerhalb einer Oktave. */
export const SIMPLE_INTERVALS: readonly IntervalDef[] = INTERVALS.slice(0, 13);

const BY_ID = new Map(INTERVALS.map((i) => [i.id, i]));

export function intervalDef(id: IntervalId): IntervalDef {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unbekanntes Intervall: ${id}`);
  return found;
}

export function intervalBySemitones(semitones: number): IntervalDef {
  const found = INTERVALS[semitones];
  if (!found || semitones < 0) throw new Error(`Kein Hör-Intervall mit ${semitones} Halbtönen`);
  return found;
}

export function isIntervalId(value: string): value is IntervalId {
  return BY_ID.has(value as IntervalId);
}

export function intervalLabel(id: IntervalId, style: IntervalNameStyle): string {
  const d = intervalDef(id);
  return style === 'long' ? d.long : d.short;
}

export interface IntervalDescription {
  /** z. B. 'kleine Sexte', 'übermäßige Quarte' */
  long: string;
  /** z. B. 'k6', 'üb4' */
  short: string;
  semitones: number;
  /** Intervallzahl 1–15 */
  number: number;
  quality: string;
}

/**
 * Benennt jede gespellte Intervallgröße (auch übermäßig/vermindert) auf Deutsch.
 * Erwartet tonal-Notation ('6m', '4A', '-3M'); die Richtung wird ignoriert.
 */
export function describeInterval(spelling: string): IntervalDescription {
  const iv = Interval.get(spelling);
  if (iv.empty) throw new Error(`Ungültiges Intervall: ${spelling}`);
  const number = Math.abs(iv.num);
  const quality = iv.q;
  const numberName = NUMBER_NAMES[number];
  if (numberName === undefined) {
    throw new Error(`Intervall zu groß für deutsche Benennung: ${spelling}`);
  }
  const semitones = Math.abs(iv.semitones);

  let long: string;
  if (number === 1 && quality === 'P') long = 'Prime';
  else if (number === 8 && quality === 'P') long = 'Oktave';
  else if (number === 15 && quality === 'P') long = 'Doppeloktave';
  else long = `${QUALITY_LONG[quality] ?? quality} ${numberName}`;

  return {
    long,
    short: `${QUALITY_SHORT[quality] ?? quality}${String(number)}`,
    semitones,
    number,
    quality,
  };
}

export interface SpelledInterval {
  /** Erster gespielter Ton (bei „ab“ der obere). */
  first: NoteName;
  second: NoteName;
  low: NoteName;
  high: NoteName;
  spelling: string;
  direction: IntervalDirection;
}

/**
 * Bildet ein Intervall vom Ausgangston aus.
 * Bei „up“ und „harmonic“ ist der Ausgangston der untere Ton, bei „down“ der obere.
 */
export function spellInterval(
  start: NoteName,
  id: IntervalId,
  direction: IntervalDirection,
  spelling: string = intervalDef(id).spelling,
): SpelledInterval {
  if (direction === 'down') {
    const low = transpose(start, `-${spelling}`);
    return { first: start, second: low, low, high: start, spelling, direction };
  }
  const high = transpose(start, spelling);
  return { first: start, second: high, low: start, high, spelling, direction };
}

/** Halbtöne zwischen zwei Tönen als Hör-Intervall (Betrag, max. Doppeloktave). */
export function intervalBetween(a: NoteName, b: NoteName): IntervalDef {
  return intervalBySemitones(Math.abs(midiOf(b) - midiOf(a)));
}
