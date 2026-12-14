import type { PitchedVoice } from '@/audio/types';
import type { Range } from '@/generators/register';
import type { Rng } from '@/generators/rng';
import {
  intervalSemitones,
  isVoicingKind,
  placeAt,
  placeVoicing,
  voicingForms,
  voicingKindsFor,
  voicingShape,
  type PlacedVoicing,
  type VoicingKind,
} from '@/generators/voicing';
import { CHORD_TYPES, chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import type { NoteName } from '@/theory/pitch';
import { listParam, PIANO_RANGE, rangeFor, REGISTER_RANGES } from '../shared';
import type { BaseQuestion, ExerciseConfig, ItemKey, Register } from '../types';

/** Karte „Akkordart erkennen“, z. B. `chord:maj7`. */
export function chordItem(type: ChordTypeId): ItemKey {
  return `chord:${type}`;
}

export function chordItems(types: readonly ChordTypeId[]): ItemKey[] {
  return types.map(chordItem);
}

export function parseChordItem(item: ItemKey): ChordTypeId | null {
  const [kind, type, rest] = item.split(':');
  if (kind !== 'chord' || type === undefined || rest !== undefined) return null;
  return isChordTypeId(type) ? type : null;
}

/** Alle Akkordarten in der festen Reihenfolge (Dreiklänge, Vierklänge, Erweiterungen). */
export const ALL_CHORD_TYPES: readonly ChordTypeId[] = CHORD_TYPES.map((c) => c.id);

export function sortChordTypes(types: readonly ChordTypeId[]): ChordTypeId[] {
  return [...new Set(types)].sort(
    (a, b) => ALL_CHORD_TYPES.indexOf(a) - ALL_CHORD_TYPES.indexOf(b),
  );
}

/** Halbtonlagen eines Akkords über dem Grundton (0–11). */
export function chromaSet(type: ChordTypeId): Set<number> {
  return new Set(chordType(type).intervals.map((iv) => ((intervalSemitones(iv) % 12) + 12) % 12));
}

/** Ähnlichkeit zweier Akkordarten: Anteil gemeinsamer Töne (Jaccard über Halbtonlagen). */
export function chordSimilarity(a: ChordTypeId, b: ChordTypeId): number {
  const x = chromaSet(a);
  const y = chromaSet(b);
  let shared = 0;
  for (const c of x) if (y.has(c)) shared++;
  return shared / (x.size + y.size - shared);
}

// ── Lage und Platzierung ─────────────────────────────────────────────────────

/** Umfänge zum Platzieren: zuerst Lage und Klangfarbe, dann weiter, zuletzt das Klavier. */
export function placementRanges(register: Register, voice: PitchedVoice): Range[] {
  return [rangeFor(register, voice), REGISTER_RANGES.wide, PIANO_RANGE];
}

/** Lagen aus den Parametern (`voicings`), Standard: enge Lage. */
export function voicingParam(config: ExerciseConfig): VoicingKind[] {
  const listed = (listParam(config, 'voicings') ?? []).filter(isVoicingKind);
  return listed.length > 0 ? listed : ['close'];
}

export interface VoicedChordQuestion extends BaseQuestion {
  type: ChordTypeId;
  root: NoteName;
  kind: VoicingKind;
  /** Umkehrung (eng, weit, Drop-2) bzw. Form A/B (Shell, Rootless). */
  form: number;
  notes: NoteName[];
  pitches: number[];
}

/** Wählt eine passende Lage und Form für einen Akkord und setzt ihn in den Umfang. */
export function voiceRandom(
  rng: Rng,
  type: ChordTypeId,
  kinds: readonly VoicingKind[],
  inversions: boolean,
  ranges: readonly Range[],
): { kind: VoicingKind; form: number; placed: PlacedVoicing } {
  const possible = voicingKindsFor(type);
  const usable = kinds.filter((k) => possible.includes(k));
  const kind = usable.length > 0 ? rng.pick(usable) : 'close';
  const forms = voicingForms(type, kind);
  const twoForms = kind === 'shell' || kind === 'rootless';
  const form = twoForms || inversions ? rng.int(0, forms - 1) : 0;
  const placed = placeVoicing(rng, ranges, voicingShape(type, kind, form));
  return { kind, form, placed };
}

/** Derselbe Grundton und dieselbe Lage, aber eine andere Akkordart (für „Deine Antwort“). */
export function revoice(
  root: NoteName,
  type: ChordTypeId,
  kind: VoicingKind,
  form: number,
): number[] | null {
  const k = voicingKindsFor(type).includes(kind) ? kind : 'close';
  const f = Math.min(form, voicingForms(type, k) - 1);
  const pitches = placeAt(root, voicingShape(type, k, f)).pitches;
  return pitches.every((p) => p >= 21 && p <= 108) ? pitches : null;
}
