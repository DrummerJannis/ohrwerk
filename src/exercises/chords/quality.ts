import { chordMusical, toneMusical } from '@/audio/plan';
import { placeAt, voicingShape } from '@/generators/voicing';
import { chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import { pickItem, pickVoice } from '../shared';
import type { ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  ALL_CHORD_TYPES,
  chordItem,
  chordItems,
  chordSimilarity,
  parseChordItem,
  placementRanges,
  revoice,
  sortChordTypes,
  voiceRandom,
  voicingParam,
  type VoicedChordQuestion,
} from './items';

export type ChordQuestion = VoicedChordQuestion;

const ALL_ITEMS = chordItems(ALL_CHORD_TYPES);

function requireType(item: ItemKey): ChordTypeId {
  const type = parseChordItem(item);
  if (type === null) throw new Error(`Keine Akkord-Karte: ${item}`);
  return type;
}

/** Wie lange ein Akkord klingt (Schläge). Vielklänge etwas länger. */
export function chordBeats(type: ChordTypeId): number {
  return chordType(type).family === 'triad' ? 3 : 4;
}

/**
 * Akkordart erkennen: Dur, Moll, vermindert, … bis zu alterierten Dominanten.
 * Parameter: `voicings` (Lagen, Standard eng) und `inversions` (Umkehrungen mischen).
 */
export const chordQuality: ExerciseLogic<ChordQuestion, ChordTypeId> = {
  id: 'chord.quality',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...ALL_ITEMS],
  isItem: (item) => parseChordItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const type = requireType(item);
    const voice = pickVoice(config, rng);
    const inversions = config.params?.inversions === true;
    const { kind, form, placed } = voiceRandom(
      rng,
      type,
      voicingParam(config),
      inversions,
      placementRanges(config.register, voice),
    );
    return { item, voice, type, kind, form, ...placed };
  },

  example(item) {
    const type = requireType(item);
    const placed = placeAt('C4', voicingShape(type, 'close', 0));
    return { item, voice: 'piano', type, kind: 'close', form: 0, ...placed };
  },

  choices(config: ExerciseConfig) {
    const types = (config.answerItems ?? config.items)
      .map(parseChordItem)
      .filter((t): t is ChordTypeId => t !== null);
    return sortChordTypes(types);
  },

  solution: (q) => q.type,

  evaluate(q, answer) {
    const correct = answer === q.type;
    if (correct) return { correct, score: 1 };
    if (!isChordTypeId(answer)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: chordItem(answer) } };
  },

  playback(q) {
    const lowest = q.pitches[0] ?? 60;
    return {
      main: chordMusical(q.pitches, chordBeats(q.type)),
      reference: toneMusical(lowest),
      canArpeggiate: true,
      tempo: 90,
    };
  },

  answerPlayback(q, answer) {
    if (!isChordTypeId(answer)) return null;
    const pitches = revoice(q.root, answer, q.kind, q.form);
    return pitches ? chordMusical(pitches, chordBeats(answer)) : null;
  },

  similarity(a, b) {
    const x = parseChordItem(a);
    const y = parseChordItem(b);
    return x === null || y === null ? 0 : chordSimilarity(x, y);
  },

  rtThresholdMs(q) {
    const family = chordType(q.type).family;
    return family === 'triad' ? 3000 : family === 'seventh' ? 3500 : 4500;
  },
};
