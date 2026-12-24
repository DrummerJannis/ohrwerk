import type { AbTask } from '@/audio/effects';
import type { Musical } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { exerciseLogic } from '@/exercises/registry';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import type { Rng } from '@/generators/rng';

/** Ein Klang zum Abspielen: Musik oder ein A/B-Vergleich (Tontechnik). */
export type LibrarySound =
  | { kind: 'musical'; musical: Musical; voice: PitchedVoice; tempo: number }
  | { kind: 'ab'; task: AbTask };

export interface LibraryEntry {
  exercise: ExerciseId;
  item: ItemKey;
}

/**
 * Klänge mit Grundton erklingen bei jedem Anhören in einer anderen Lage, so wie in den Fragen.
 * Alles andere spielt das feste Beispiel der Übung (Rhythmus, Stimmen, Tontechnik, Lieder):
 * Dort zählt genau dieser eine Klang.
 */
const RANDOM_ROOT: ReadonlySet<ExerciseId> = new Set<ExerciseId>([
  'interval.identify',
  'chord.quality',
  'chord.inversion',
  'chord.outerVoice',
  'scale.identify',
  'scale.modeOverDrone',
  'degree.single',
  'harmony.chordDegree',
  'harmony.cadenceType',
  'harmony.progression',
  'harmony.chromatic',
  'harmony.modulation',
]);

function questionFor(entry: LibraryEntry, voice: PitchedVoice, rng: Rng): BaseQuestion {
  const logic = exerciseLogic(entry.exercise);
  return RANDOM_ROOT.has(entry.exercise)
    ? logic.generate({ items: [entry.item], voices: [voice], register: 'normal' }, rng, {
        target: entry.item,
      })
    : logic.example(entry.item);
}

/**
 * Was beim Antippen erklingt. Wo die Übung eine Auflösung kennt, klingt diese (Taktart mit
 * Zählzeiten, Töne einzeln und zusammen): In der Bibliothek gibt es nichts zu erraten.
 */
export function librarySound(entry: LibraryEntry, voice: PitchedVoice, rng: Rng): LibrarySound {
  const logic = exerciseLogic(entry.exercise);
  const q = questionFor(entry, voice, rng);
  const playback = logic.playback(q);
  if (playback.ab) return { kind: 'ab', task: playback.ab };
  return {
    kind: 'musical',
    musical: playback.solution ?? playback.main,
    voice: q.voice,
    tempo: playback.tempo,
  };
}

/**
 * Zwei Klänge zum Vergleichen. Aus derselben Übung mit Grundton klingen beide auf demselben
 * Grundton (die Übung spielt die zweite Antwort in der ersten Frage), sonst jeder für sich.
 */
export function compareSounds(
  first: LibraryEntry,
  second: LibraryEntry,
  voice: PitchedVoice,
  rng: Rng,
): [LibrarySound, LibrarySound] {
  if (first.exercise === second.exercise && RANDOM_ROOT.has(first.exercise)) {
    const logic = exerciseLogic(first.exercise);
    const config = {
      items: [first.item, second.item],
      voices: [voice],
      register: 'normal' as const,
    };
    const q = logic.generate(config, rng, { target: first.item });
    const playback = logic.playback(q);
    const other = logic.generate(config, rng, { target: second.item });
    const same = logic.answerPlayback(q, logic.solution(other));
    const a: LibrarySound = {
      kind: 'musical',
      musical: playback.solution ?? playback.main,
      voice: q.voice,
      tempo: playback.tempo,
    };
    if (same) return [a, { kind: 'musical', musical: same, voice: q.voice, tempo: playback.tempo }];
    const own = logic.playback(other);
    return [
      a,
      { kind: 'musical', musical: own.solution ?? own.main, voice: other.voice, tempo: own.tempo },
    ];
  }
  return [librarySound(first, voice, rng), librarySound(second, voice, rng)];
}
