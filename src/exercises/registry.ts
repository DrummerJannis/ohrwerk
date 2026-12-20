import { chordInversion } from './chords/inversion';
import { chordOuterVoice } from './chords/outer-voice';
import { chordPlay } from './chords/play';
import { chordQuality } from './chords/quality';
import { intervalChain } from './intervals/chain';
import { intervalCompare } from './intervals/compare';
import { intervalIdentify } from './intervals/identify';
import { intervalPlay } from './intervals/play';
import { pitchAbsolute } from './pitch/absolute';
import { pitchCompare } from './pitch/compare';
import { pitchContour } from './pitch/contour';
import { pitchFindNote } from './pitch/find-note';
import { pitchIntonation } from './pitch/intonation';
import { scaleIdentify } from './scales/identify';
import { scaleModeOverDrone } from './scales/mode-over-drone';
import { scaleWrongNote } from './scales/wrong-note';
import { degreeSingle } from './degrees/single';
import { degreeSequence } from './degrees/sequence';
import { harmonyCadenceType } from './harmony/cadence-type';
import { harmonyChordDegree } from './harmony/chord-degree';
import { harmonyChromatic } from './harmony/chromatic';
import { harmonyModulation } from './harmony/modulation';
import { harmonyBassline, harmonyDictation, harmonyTopline } from './harmony/lines';
import { harmonyProgression } from './harmony/progression';
import { theoryChord } from './theory/chord';
import { theoryFunction } from './theory/function';
import { theoryInterval } from './theory/interval';
import { theoryKey } from './theory/key';
import { theoryKeys } from './theory/keys';
import { byEarBass } from './by-ear/bass';
import { byEarChords } from './by-ear/chords';
import { byEarMelody } from './by-ear/melody';
import { melodyDictation } from './melody/dictation';
import { rhythmDictation } from './rhythm/dictation';
import { rhythmMeter } from './rhythm/meter';
import { rhythmPolyrhythm } from './rhythm/polyrhythm';
import { rhythmSubdivision } from './rhythm/subdivision';
import { rhythmSwing } from './rhythm/swing';
import { rhythmTempo } from './rhythm/tempo';
import { rhythmTempoMemory } from './rhythm/tempo-memory';
import { rhythmTiming } from './rhythm/timing';
import { theoryRhythm } from './theory/rhythm';
import { theoryScale } from './theory/scale';
import { theoryStaff } from './theory/staff';
import type { AnyExercise, ExerciseId, ItemKey } from './types';
import { chordSingTones } from './sing/chord-tones';
import { intervalSing, singInterval } from './sing/interval';
import { singAbsolute } from './sing/absolute';
import { singMatch } from './sing/match';
import { singScaleTriad } from './sing/scale-triad';
import { singLowerVoice, singSightReading } from './sing/sight-reading';
import { polyCount } from './poly/count';
import { polyMiddleVoice } from './poly/middle-voice';
import { polyMotion } from './poly/motion';
import { polyWhichVoice } from './poly/which-voice';
import { engCompression } from './eng/compression';
import { engDistortion } from './eng/distortion';
import { engEq } from './eng/eq';
import { engLevel } from './eng/level';
import { engPan } from './eng/pan';
import { engReverb } from './eng/reverb';

/** Alle fertigen Übungstypen. Kurse zeigen nur Einheiten, deren Übung hier steht (D-016). */
const EXERCISES: readonly AnyExercise[] = [
  intervalIdentify,
  intervalCompare,
  intervalPlay,
  intervalChain,
  pitchCompare,
  pitchContour,
  pitchFindNote,
  pitchIntonation,
  pitchAbsolute,
  theoryKeys,
  theoryRhythm,
  theoryStaff,
  theoryInterval,
  theoryKey,
  theoryChord,
  theoryFunction,
  theoryScale,
  chordQuality,
  chordInversion,
  chordOuterVoice,
  chordPlay,
  scaleIdentify,
  scaleModeOverDrone,
  scaleWrongNote,
  degreeSingle,
  degreeSequence,
  harmonyChordDegree,
  harmonyCadenceType,
  harmonyProgression,
  harmonyBassline,
  harmonyTopline,
  harmonyDictation,
  harmonyChromatic,
  harmonyModulation,
  byEarMelody,
  byEarBass,
  byEarChords,
  melodyDictation,
  rhythmDictation,
  rhythmTiming,
  rhythmMeter,
  rhythmTempo,
  rhythmTempoMemory,
  rhythmSubdivision,
  rhythmSwing,
  rhythmPolyrhythm,
  singMatch,
  singInterval,
  intervalSing,
  singScaleTriad,
  chordSingTones,
  singSightReading,
  singLowerVoice,
  singAbsolute,
  polyCount,
  polyMotion,
  polyWhichVoice,
  polyMiddleVoice,
  engLevel,
  engPan,
  engEq,
  engReverb,
  engCompression,
  engDistortion,
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function exerciseIds(): ExerciseId[] {
  return EXERCISES.map((e) => e.id);
}

export function hasExercise(id: ExerciseId): boolean {
  return BY_ID.has(id);
}

export function exerciseLogic(id: ExerciseId): AnyExercise {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unbekannte Übung: ${id}`);
  return found;
}

/** Zu welcher Übung gehört eine Karte? */
export function exerciseForItem(item: ItemKey): AnyExercise | null {
  return EXERCISES.find((e) => e.isItem(item)) ?? null;
}
