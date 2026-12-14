import { createRng } from '@/generators/rng';
import type { Rng } from '@/generators/rng';
import {
  DIATONIC_TRIADS,
  isTemplateId,
  parseToken,
  tokenBases,
  voiceTokens,
  type ProgressionStyle,
  type ProgressionTemplateId,
} from '@/generators/progression';
import type { VoicedChord, VoicingStyle } from '@/generators/voice-leading';
import { chordVoices } from '@/generators/cadence';
import { keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { midiOf, nearestNote, parsePitchClass } from '@/theory/pitch';
import type { NoteName } from '@/theory/pitch';
import type { ContextChord, KeyContext } from '../degrees/context';
import { keyOf } from '../degrees/context';
import type { ItemKey } from '../types';

export const HARMONY_MODES = ['major', 'minor'] as const satisfies readonly Mode[];

export function isMode(value: unknown): value is Mode {
  return value === 'major' || value === 'minor';
}

// ── Karten ───────────────────────────────────────────────────────────────────

/** Akkordstufe nach Kadenz, z. B. `hdeg:major:vi`, `hdeg:minor:V7`. */
export function chordDegreeItem(mode: Mode, token: string): ItemKey {
  return `hdeg:${mode}:${token}`;
}

export function parseChordDegreeItem(item: ItemKey): { mode: Mode; token: string } | null {
  const [kind, mode, token, rest] = item.split(':');
  if (kind !== 'hdeg' || rest !== undefined || !isMode(mode) || token === undefined) return null;
  return parseToken(mode, token) ? { mode, token } : null;
}

/** Bausteine für Akkordstufen: leitereigene Drei- und Vierklänge (ohne Umkehrungen). */
export function chordDegreeTokens(mode: Mode): string[] {
  return tokenBases(mode).filter((t) => !t.endsWith('7') || t === 'V7' || t === 'vii07');
}

export const CADENCE_TYPES = ['authentic', 'half', 'plagal', 'deceptive'] as const;
export type CadenceType = (typeof CADENCE_TYPES)[number];

export function isCadenceType(value: unknown): value is CadenceType {
  return typeof value === 'string' && (CADENCE_TYPES as readonly string[]).includes(value);
}

/** Schlussart, z. B. `cad:major:deceptive`. */
export function cadenceTypeItem(mode: Mode, type: CadenceType): ItemKey {
  return `cad:${mode}:${type}`;
}

export function parseCadenceTypeItem(item: ItemKey): { mode: Mode; type: CadenceType } | null {
  const [kind, mode, type, rest] = item.split(':');
  if (kind !== 'cad' || rest !== undefined || !isMode(mode) || !isCadenceType(type)) return null;
  return { mode, type };
}

/** Akkordfolge nach Vorlage, z. B. `prog:axis`. */
export function progressionItem(id: ProgressionTemplateId): ItemKey {
  return `prog:${id}`;
}

export function parseProgressionItem(item: ItemKey): ProgressionTemplateId | null {
  const [kind, id, rest] = item.split(':');
  if (kind !== 'prog' || rest !== undefined || id === undefined) return null;
  return isTemplateId(id) ? id : null;
}

/**
 * Akkordvorräte für Basslinie, Oberstimme und Akkorddiktat. Die Karte nennt den Vorrat,
 * damit „mit Umkehrungen“ eine eigene Karte ist und nicht dieselbe wie „nur I, IV, V“.
 */
export interface ChordSet {
  mode: Mode;
  tokens: readonly string[];
  /** Grammatik: Pop erlaubt auch V → IV. */
  grammar: ProgressionStyle;
  /** Endet auf der Tonika (sonst frei). */
  endOnTonic: boolean;
  /** Mindestens so viele chromatische Akkorde je Folge. */
  minChromatic?: number;
  /** Nur fürs Akkorddiktat (Bass- und Oberstimme wären chromatisch, nicht als Stufe benennbar). */
  dictationOnly?: boolean;
  /** Kürzeste sinnvolle Folge. */
  minLength?: number;
}

export const CHORD_SETS = {
  tsd: { mode: 'major', tokens: ['I', 'IV', 'V'], grammar: 'pop', endOnTonic: false },
  'tsd-minor': { mode: 'minor', tokens: ['i', 'iv', 'V'], grammar: 'pop', endOnTonic: false },
  diatonic: { mode: 'major', tokens: DIATONIC_TRIADS.major, grammar: 'classic', endOnTonic: true },
  minor: { mode: 'minor', tokens: DIATONIC_TRIADS.minor, grammar: 'classic', endOnTonic: true },
  inv: {
    mode: 'major',
    tokens: ['I', 'I.1', 'I.2', 'ii.1', 'IV', 'V', 'V.1', 'V7', 'vi'],
    grammar: 'classic',
    endOnTonic: true,
  },
  chroma: {
    mode: 'major',
    tokens: ['I', 'I.1', 'I.2', 'ii', 'IV', 'V', 'V7', 'vi', 'V7/V', 'V7/ii', 'V7/vi'],
    grammar: 'classic',
    endOnTonic: true,
    minChromatic: 1,
    dictationOnly: true,
    minLength: 4,
  },
  exam: {
    mode: 'major',
    tokens: ['I', 'I.1', 'I.2', 'ii', 'IV', 'iv', 'V7', 'vi', 'V7/V', 'V7/ii', 'V7/IV', 'bVI'],
    grammar: 'classic',
    endOnTonic: true,
    minChromatic: 2,
    dictationOnly: true,
    minLength: 6,
  },
} as const satisfies Record<string, ChordSet>;

export type ChordSetId = keyof typeof CHORD_SETS;

export function isChordSetId(value: unknown): value is ChordSetId {
  return typeof value === 'string' && Object.hasOwn(CHORD_SETS, value);
}

export function chordSet(id: ChordSetId): ChordSet {
  return CHORD_SETS[id];
}

export const LINE_LENGTHS = [3, 4, 5, 6, 7, 8] as const;
export type LineLength = (typeof LINE_LENGTHS)[number];

export type LineKind = 'hbass' | 'htop' | 'hdict';

/** Folge aus einem Vorrat, z. B. `hbass:tsd:4` (Basslinie), `htop:…`, `hdict:diatonic:4`. */
export function lineItem(kind: LineKind, set: ChordSetId, length: LineLength): ItemKey {
  return `${kind}:${set}:${String(length)}`;
}

export function parseLineItem(
  item: ItemKey,
  kind: LineKind,
): { set: ChordSetId; length: LineLength } | null {
  const [k, set, raw, rest] = item.split(':');
  if (k !== kind || rest !== undefined || !isChordSetId(set)) return null;
  const length = Number(raw);
  return lineAllowed(kind, set, length) ? { set, length: length as LineLength } : null;
}

/** Gibt es diese Folge? Chromatische Vorräte nur im Diktat und erst ab ihrer Mindestlänge. */
export function lineAllowed(kind: LineKind, set: ChordSetId, length: number): boolean {
  const def: ChordSet = CHORD_SETS[set];
  if (def.dictationOnly === true && kind !== 'hdict') return false;
  if (length < (def.minLength ?? 0)) return false;
  return (LINE_LENGTHS as readonly number[]).includes(length);
}

// ── Tonart und Satz ──────────────────────────────────────────────────────────

/** Zufällige Tonart (bis 6 Vorzeichen) ohne Kadenz, Grundton zwischen g und fis¹. */
export function pickHarmonyKey(rng: Rng, mode: Mode): KeyContext {
  const key = rng.pick(keysUpTo(6, mode));
  return {
    context: mode,
    frame: 'cadence',
    tonic: nearestNote(parsePitchClass(key.tonic).pc, 60.5),
    cadence: null,
  };
}

/** Beispiel-Tonarten fürs Lernheft: C-Dur und a-Moll. */
export function exampleKey(mode: Mode): KeyContext {
  return { context: mode, frame: 'cadence', tonic: mode === 'major' ? 'C4' : 'A3', cadence: null };
}

export function harmonyKeyRef(ctx: KeyContext): KeyRef {
  return keyOf(ctx);
}

/** Gesetzte Akkorde als reine Daten. */
export function toContextChords(chords: readonly VoicedChord[]): ContextChord[] {
  return chords.map((c) => ({ pitches: chordVoices(c).map(midiOf), beats: c.beats }));
}

/** Setzt Bausteine um die Lage der Tonart (Oberstimmen um die Quinte über dem Grundton). */
export function voiceInKey(
  rng: Rng,
  ctx: KeyContext,
  tokens: readonly string[],
  style: VoicingStyle,
  beats: (index: number, count: number) => number,
): VoicedChord[] {
  return voiceTokens(rng, keyOf(ctx), tokens, { center: midiOf(ctx.tonic) + 7, style, beats });
}

/** Gleicher Satz für „Deine Antwort“: fester Zufall, damit es reproduzierbar bleibt. */
export function answerRng(): Rng {
  return createRng(11);
}

export type { NoteName };
