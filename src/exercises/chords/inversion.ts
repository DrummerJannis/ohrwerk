import { chordMusical, toneMusical } from '@/audio/plan';
import { maxInversion, placeAt, placeVoicing, voicingShape } from '@/generators/voicing';
import { chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import { listParam, pickItem, pickVoice } from '../shared';
import type { ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { placementRanges, type VoicedChordQuestion } from './items';

/** Drei- oder Vierklang. */
export type ChordSize = 3 | 4;

/** Karte „Umkehrung erkennen“, z. B. `inversion:3:1` (Sextakkord). */
export function inversionItem(size: ChordSize, inversion: number): ItemKey {
  return `inversion:${String(size)}:${String(inversion)}`;
}

export function inversionItems(size: ChordSize): ItemKey[] {
  return Array.from({ length: size }, (_, i) => inversionItem(size, i));
}

export function parseInversionItem(item: ItemKey): { size: ChordSize; inversion: number } | null {
  const [kind, sizeText, invText, rest] = item.split(':');
  if (kind !== 'inversion' || rest !== undefined) return null;
  const size = Number(sizeText);
  const inversion = Number(invText);
  if (size !== 3 && size !== 4) return null;
  if (!Number.isInteger(inversion) || inversion < 0 || inversion >= size) return null;
  return { size, inversion };
}

/** Standard-Akkorde: Dur und Moll bzw. die drei häufigsten Septakkorde. */
const DEFAULT_TYPES: Record<ChordSize, readonly ChordTypeId[]> = {
  3: ['dur', 'moll'],
  4: ['dom7', 'maj7', 'm7'],
};

/** Akkordarten aus `types`, die zur Größe passen und Umkehrungen haben. */
export function inversionTypes(config: ExerciseConfig, size: ChordSize): readonly ChordTypeId[] {
  const listed = (listParam(config, 'types') ?? [])
    .filter(isChordTypeId)
    .filter((t) => chordType(t).intervals.length === size && maxInversion(t) === size - 1);
  return listed.length > 0 ? listed : DEFAULT_TYPES[size];
}

export interface InversionQuestion extends VoicedChordQuestion {
  size: ChordSize;
  inversion: number;
}

function requireItem(item: ItemKey) {
  const parsed = parseInversionItem(item);
  if (!parsed) throw new Error(`Keine Umkehrungs-Karte: ${item}`);
  return parsed;
}

/**
 * Umkehrung erkennen: Grundstellung, Sextakkord, Quartsextakkord (Dreiklänge) bzw.
 * Grundstellung bis Sekundakkord (Vierklänge). Geantwortet wird mit der Karte selbst.
 * Parameter: `types` (Akkordarten), `voicings` ('close' oder 'open').
 */
export const chordInversion: ExerciseLogic<InversionQuestion, ItemKey> = {
  id: 'chord.inversion',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...inversionItems(3), ...inversionItems(4)],
  isItem: (item) => parseInversionItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { size, inversion } = requireItem(item);
    const voice = pickVoice(config, rng);
    const type = rng.pick(inversionTypes(config, size));
    const open = (listParam(config, 'voicings') ?? []).includes('open') && rng.next() < 0.5;
    const kind = open ? 'open' : 'close';
    const placed = placeVoicing(
      rng,
      placementRanges(config.register, voice),
      voicingShape(type, kind, inversion),
    );
    return { item, voice, type, kind, form: inversion, size, inversion, ...placed };
  },

  example(item) {
    const { size, inversion } = requireItem(item);
    const type = DEFAULT_TYPES[size][0] ?? 'dur';
    const placed = placeAt('C4', voicingShape(type, 'close', inversion));
    return {
      item,
      voice: 'piano',
      type,
      kind: 'close',
      form: inversion,
      size,
      inversion,
      ...placed,
    };
  },

  choices(config: ExerciseConfig, q) {
    return (config.answerItems ?? config.items)
      .map((item) => ({ item, parsed: parseInversionItem(item) }))
      .filter(({ parsed }) => parsed?.size === q.size)
      .sort((a, b) => (a.parsed?.inversion ?? 0) - (b.parsed?.inversion ?? 0))
      .map(({ item }) => item);
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseInversionItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    return {
      main: chordMusical(q.pitches, 3),
      reference: toneMusical(q.pitches[0] ?? 60),
      canArpeggiate: true,
      tempo: 90,
    };
  },

  answerPlayback(q, answer) {
    const parsed = parseInversionItem(answer);
    if (parsed?.size !== q.size) return null;
    const placed = placeAt(q.root, voicingShape(q.type, q.kind, parsed.inversion));
    return chordMusical(placed.pitches, 3);
  },

  similarity(a, b) {
    const x = parseInversionItem(a);
    const y = parseInversionItem(b);
    if (!x || x.size !== y?.size) return 0;
    return 1 - Math.abs(x.inversion - y.inversion) / x.size;
  },

  rtThresholdMs: (q) => (q.size === 3 ? 3500 : 4500),
};
