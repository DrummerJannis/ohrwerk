import { toneMusical } from '@/audio/plan';
import { createRng } from '@/generators/rng';
import { midiOf, type NoteName } from '@/theory/pitch';
import { pickItem, pickVoice, stringParam } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  cadenceChords,
  contextMusical,
  degreePlacements,
  degreeSpan,
  frameFor,
  inContext,
  keyOf,
  pickKeyContext,
  resolutionInContext,
  resolutionMusical,
  resolutionPitches,
  spellDegree,
  type Frame,
  type KeyContext,
} from './context';
import {
  DIATONIC,
  DEGREE_IDS,
  degreeItem,
  degreeItems,
  degreeSemitones,
  degreeSimilarity,
  isDegreeId,
  parseDegreeItem,
  sortDegrees,
  DEGREE_CONTEXTS,
  type DegreeContext,
  type DegreeId,
} from './items';

export interface DegreeQuestion extends BaseQuestion, KeyContext {
  degree: DegreeId;
  pitch: number;
  /** Der Ton richtig geschrieben, z. B. `Ges4` als ♭3 in Es-Dur. */
  note: NoteName;
}

/** Wie die Tonart erklingt: Parameter `frame` (Standard Kadenz). */
export function frameParam(config: ExerciseConfig): Frame {
  return stringParam(config, 'frame', 'cadence') === 'drone' ? 'drone' : 'cadence';
}

function requireItem(item: ItemKey): { context: DegreeContext; id: DegreeId } {
  const parsed = parseDegreeItem(item);
  if (!parsed) throw new Error(`Keine Stufen-Karte: ${item}`);
  return parsed;
}

/** Der Ton in der Lage, die einem anderen Ton am nächsten liegt. */
export function nearestPlacement(tonicMidi: number, id: DegreeId, near: number): number {
  const base = tonicMidi + degreeSemitones(id);
  return base + Math.round((near - base) / 12) * 12;
}

/** Feste Beispiele für das Lernheft: C-Dur, c-Moll, D dorisch, G mixolydisch, mit Kadenz. */
const EXAMPLE_TONIC: Record<DegreeContext, NoteName> = {
  major: 'C4',
  minor: 'C4',
  dorian: 'D4',
  mixolydian: 'G3',
};

/**
 * Tonstufe erkennen: Erst klingt die Tonart (Kadenz oder Drone), dann ein Ton.
 * Gefragt ist seine Stufe. Nach der Antwort löst er sich zum Grundton auf.
 */
export const degreeSingle: ExerciseLogic<DegreeQuestion, DegreeId> = {
  id: 'degree.single',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => DEGREE_CONTEXTS.flatMap((ctx) => degreeItems(ctx, [...DEGREE_IDS])),
  isItem: (item) => parseDegreeItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { context, id } = requireItem(item);
    const voice = pickVoice(config, rng);
    const key = pickKeyContext(rng, context, frameParam(config));
    const tonicMidi = midiOf(key.tonic);
    const options = degreePlacements(tonicMidi, id, degreeSpan(config.register));
    const pitch = options.length > 0 ? rng.pick(options) : tonicMidi + degreeSemitones(id);
    return { item, voice, ...key, degree: id, pitch, note: spellDegree(key.tonic, id, pitch) };
  },

  example(item) {
    const { context, id } = requireItem(item);
    const tonic = EXAMPLE_TONIC[context];
    const tonicMidi = midiOf(tonic);
    const frame = frameFor(context, 'cadence');
    const pitch = tonicMidi + degreeSemitones(id);
    const cadence =
      frame === 'cadence'
        ? cadenceChords(createRng(7), keyOf({ context, tonic }), tonicMidi)
        : null;
    return {
      item,
      voice: 'piano',
      context,
      frame,
      tonic,
      cadence,
      degree: id,
      pitch,
      note: spellDegree(tonic, id, pitch),
    };
  },

  choices(config: ExerciseConfig, q) {
    const ids: DegreeId[] = [];
    for (const item of config.answerItems ?? config.items) {
      const parsed = parseDegreeItem(item);
      if (parsed?.context === q.context) ids.push(parsed.id);
    }
    return ids.length > 0 ? sortDegrees(ids) : [...DIATONIC[q.context]];
  },

  solution: (q) => q.degree,

  evaluate(q, answer) {
    const correct = answer === q.degree;
    if (correct) return { correct, score: 1 };
    if (!isDegreeId(answer)) return { correct, score: 0 };
    return {
      correct,
      score: 0,
      confusion: { expected: q.item, given: degreeItem(q.context, answer) },
    };
  },

  playback(q) {
    const tonicMidi = midiOf(q.tonic);
    return {
      main: inContext(q, toneMusical(q.pitch, 2)),
      reference: contextMusical(q),
      canArpeggiate: false,
      tempo: 96,
      solution: inContext(q, resolutionMusical(resolutionPitches(q.context, tonicMidi, q.pitch))),
      afterAnswer: resolutionInContext(q, q.pitch),
    };
  },

  answerPlayback(q, answer) {
    if (!isDegreeId(answer)) return null;
    const tonicMidi = midiOf(q.tonic);
    const pitch = nearestPlacement(tonicMidi, answer, q.pitch);
    return inContext(q, resolutionMusical(resolutionPitches(q.context, tonicMidi, pitch)));
  },

  similarity: degreeSimilarity,

  rtThresholdMs: () => 2500,
};
