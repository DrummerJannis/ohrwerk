import {
  chordType,
  midiOf,
  midiToNote,
  transpose,
  type ChordTypeId,
  type NoteName,
} from '@/theory';
import { pickStart, type Range } from './register';
import type { Rng } from './rng';

/**
 * Wie die Töne eines Akkords verteilt sind:
 * - `close`: enge Lage, alle Töne so dicht wie möglich (mit Umkehrung).
 * - `open`: weite Lage, der zweitunterste Ton der engen Lage wandert eine Oktave höher.
 * - `drop2`: der zweithöchste Ton der engen Lage wandert eine Oktave tiefer (ab vier Tönen).
 * - `shell`: Grundton mit Terz und Septime (Form A: 1-3-7, Form B: 1-7-3).
 * - `rootless`: Terz, Quinte, Septime, None ohne Grundton in der Hand, der Grundton
 *   eine Oktave tiefer im Bass (Form A beginnt mit der Terz, Form B mit der Septime).
 */
export type VoicingKind = 'close' | 'open' | 'drop2' | 'shell' | 'rootless';

export const VOICING_KINDS: readonly VoicingKind[] = [
  'close',
  'open',
  'drop2',
  'shell',
  'rootless',
];

export function isVoicingKind(value: string): value is VoicingKind {
  return (VOICING_KINDS as readonly string[]).includes(value);
}

/** Ein Akkordton: Intervall vom Grundton plus Oktavverschiebung. */
export interface Voice {
  interval: string;
  octave: number;
}

/** Halbtöne eines Intervalls in tonal-Notation, z. B. '9M' → 14. */
export function intervalSemitones(interval: string): number {
  return midiOf(transpose('C4', interval)) - 60;
}

function offsetOf(v: Voice): number {
  return intervalSemitones(v.interval) + 12 * v.octave;
}

function sortVoices(voices: Voice[]): Voice[] {
  return [...voices].sort((a, b) => offsetOf(a) - offsetOf(b));
}

/** Intervall für eine Oktavverschiebung, z. B. 1 → '8P', −2 → '-15P'. */
function octaveInterval(octave: number): string {
  const size = 7 * Math.abs(octave) + 1;
  return `${octave < 0 ? '-' : ''}${String(size)}P`;
}

/** Zahl eines Intervalls ohne Qualität, z. B. '13m' → 13. */
function intervalNumber(interval: string): number {
  return Number.parseInt(interval, 10);
}

/** Ob alle Akkordtöne innerhalb einer Oktave liegen (dann gibt es Umkehrungen). */
function isSimple(type: ChordTypeId): boolean {
  return chordType(type).intervals.every((iv) => intervalNumber(iv) <= 7);
}

/** Höchste Umkehrung: Drei- und Vierklänge ja, Akkorde mit None & Co. nicht. */
export function maxInversion(type: ChordTypeId): number {
  return isSimple(type) ? chordType(type).intervals.length - 1 : 0;
}

/** Terz-ähnlicher Leitton (Terz, sonst Quarte oder Sekunde bei sus). */
function thirdOf(type: ChordTypeId): string | null {
  const ivs = chordType(type).intervals;
  return (
    ivs.find((iv) => intervalNumber(iv) === 3) ??
    ivs.find((iv) => intervalNumber(iv) === 4) ??
    ivs.find((iv) => intervalNumber(iv) === 2) ??
    null
  );
}

/** Septime, sonst Sexte (für 6 und m6). */
function seventhOf(type: ChordTypeId): string | null {
  const ivs = chordType(type).intervals;
  return (
    ivs.find((iv) => intervalNumber(iv) === 7) ?? ivs.find((iv) => intervalNumber(iv) === 6) ?? null
  );
}

/** Welche Lagen für einen Akkordtyp sinnvoll sind. */
export function voicingKindsFor(type: ChordTypeId): VoicingKind[] {
  const t = chordType(type);
  const kinds: VoicingKind[] = ['close'];
  const n = t.intervals.length;
  if (n >= 3 && isSimple(type)) kinds.push('open');
  if (n === 4 && isSimple(type)) kinds.push('drop2');
  const hasSeventh = t.intervals.some((iv) => intervalNumber(iv) === 7);
  if (t.family !== 'triad' && thirdOf(type) !== null && seventhOf(type) !== null) {
    kinds.push('shell');
    if (hasSeventh) kinds.push('rootless');
  }
  return kinds;
}

/** Anzahl der Formen einer Lage (Umkehrungen bzw. Form A/B). */
export function voicingForms(type: ChordTypeId, kind: VoicingKind): number {
  return kind === 'shell' || kind === 'rootless' ? 2 : maxInversion(type) + 1;
}

function closeVoices(type: ChordTypeId, inversion: number): Voice[] {
  const base = chordType(type).intervals.map((interval) => ({ interval, octave: 0 }));
  const inv = Math.min(Math.max(0, inversion), maxInversion(type));
  return sortVoices(base.map((v, i) => (i < inv ? { ...v, octave: 1 } : v)));
}

function shellVoices(type: ChordTypeId, form: number): Voice[] {
  const third = thirdOf(type);
  const seventh = seventhOf(type);
  if (third === null || seventh === null) throw new Error(`Kein Shell-Voicing für ${type}`);
  const root = { interval: '1P', octave: 0 };
  return form % 2 === 0
    ? [root, { interval: third, octave: 0 }, { interval: seventh, octave: 0 }]
    : [root, { interval: seventh, octave: 0 }, { interval: third, octave: 1 }];
}

function rootlessVoices(type: ChordTypeId, form: number): Voice[] {
  const t = chordType(type);
  let upper = t.intervals.filter((iv) => iv !== '1P');
  if (!upper.some((iv) => intervalNumber(iv) === 9)) upper.push('9M');
  // Höchstens vier Töne in der Hand: zuerst fällt die reine Quinte weg.
  if (upper.length > 4) upper = upper.filter((iv) => iv !== '5P');
  while (upper.length > 4) upper = upper.slice(0, -1);

  const third = thirdOf(type);
  const seventh = seventhOf(type);
  const start = form % 2 === 0 ? third : seventh;
  if (start === null) throw new Error(`Kein Rootless-Voicing für ${type}`);

  // Tonklassen aufsteigend ab dem Startton stapeln.
  const pcOf = (iv: string) => ((intervalSemitones(iv) % 12) + 12) % 12;
  const startPc = pcOf(start);
  const ordered = [...upper].sort(
    (a, b) => ((pcOf(a) - startPc + 12) % 12) - ((pcOf(b) - startPc + 12) % 12),
  );
  const voices: Voice[] = [];
  let previous = -1;
  for (const iv of ordered) {
    let offset = pcOf(iv);
    while (offset <= previous) offset += 12;
    previous = offset;
    voices.push({ interval: iv, octave: (offset - intervalSemitones(iv)) / 12 });
  }
  return [{ interval: '1P', octave: -1 }, ...voices];
}

/**
 * Verteilung eines Akkords relativ zum Grundton, tiefster Ton zuerst.
 * `form` ist bei engen, weiten und Drop-2-Lagen die Umkehrung, bei Shell und Rootless Form A/B.
 */
export function voicingShape(type: ChordTypeId, kind: VoicingKind, form = 0): Voice[] {
  if (!voicingKindsFor(type).includes(kind)) {
    throw new Error(`Lage ${kind} passt nicht zu ${type}`);
  }
  switch (kind) {
    case 'close':
      return closeVoices(type, form);
    case 'open': {
      const close = closeVoices(type, form);
      return sortVoices(close.map((v, i) => (i === 1 ? { ...v, octave: v.octave + 1 } : v)));
    }
    case 'drop2': {
      const close = closeVoices(type, form);
      const index = close.length - 2;
      return sortVoices(close.map((v, i) => (i === index ? { ...v, octave: v.octave - 1 } : v)));
    }
    case 'shell':
      return shellVoices(type, form);
    case 'rootless':
      return rootlessVoices(type, form);
  }
}

/** Ausdehnung einer Verteilung in Halbtönen unter und über dem Grundton. */
export function shapeExtent(voices: readonly Voice[]): { below: number; above: number } {
  const offsets = voices.map(offsetOf);
  return { below: Math.max(0, -Math.min(...offsets)), above: Math.max(0, ...offsets) };
}

/** Setzt eine Verteilung auf einen Grundton. Ergebnis aufsteigend und richtig geschrieben. */
export function voiceAt(root: NoteName, voices: readonly Voice[]): NoteName[] {
  return sortVoices([...voices]).map((v) => {
    const note = transpose(root, v.interval);
    return v.octave === 0 ? note : transpose(note, octaveInterval(v.octave));
  });
}

export interface PlacedVoicing {
  root: NoteName;
  notes: NoteName[];
  pitches: number[];
}

/**
 * Wählt einen zufälligen Grundton, sodass die ganze Verteilung im Umfang liegt.
 * Passt sie nicht, wird der Umfang schrittweise erweitert (bis zum Klavier).
 */
export function placeVoicing(
  rng: Rng,
  ranges: readonly Range[],
  voices: readonly Voice[],
): PlacedVoicing {
  const extent = shapeExtent(voices);
  for (const range of ranges) {
    const root = pickStart(rng, range, extent);
    if (root !== null) {
      const notes = voiceAt(root, voices);
      return { root, notes, pitches: notes.map(midiOf) };
    }
  }
  const fallback = midiToNote(60);
  const notes = voiceAt(fallback, voices);
  return { root: fallback, notes, pitches: notes.map(midiOf) };
}

/** Feste Lage um einen Grundton (für Lernheft-Beispiele). */
export function placeAt(root: NoteName, voices: readonly Voice[]): PlacedVoicing {
  const notes = voiceAt(root, voices);
  return { root, notes, pitches: notes.map(midiOf) };
}
