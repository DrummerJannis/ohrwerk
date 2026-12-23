import type { PitchedVoice } from '@/audio/types';
import type { ExerciseConfig, ExerciseId, ItemKey } from '@/exercises/types';
import type { Rng } from '@/generators/rng';
import type { LessonSpec } from './courses/types';
import type { SrsCard } from './srs/srs';

/**
 * Nebenbei hören (D-135): Ohrwerk spielt Klänge, man rät still mit, dann kommt der Name. Das
 * passt zu Übungen, deren Karten einen Klang benennen. Kurzes Hören neben dem aktiven Training
 * verstärkt den Lerneffekt, ohne dass man dafür mehr gezielt üben muss.
 */
export const LISTEN_EXERCISES = [
  'interval.identify',
  'chord.quality',
  'chord.inversion',
  'scale.identify',
  'scale.modeOverDrone',
  'degree.single',
  'harmony.chordDegree',
  'harmony.cadenceType',
  'pitch.absolute',
] as const satisfies readonly ExerciseId[];

const LISTENABLE = new Set<string>(LISTEN_EXERCISES);

export function canListen(exercise: ExerciseId): boolean {
  return LISTENABLE.has(exercise);
}

/** Karten einer Übung mit gemeinsamer Einstellung und Gewicht je Karte. */
export interface ListenGroup {
  exercise: ExerciseId;
  config: ExerciseConfig;
  weights: readonly number[];
}

export interface ListenPick {
  group: number;
  item: ItemKey;
}

/** Neue Karten einer Einheit kommen so viel häufiger als die bekannten. */
const NEW_WEIGHT = 3;
/** Wackelige Karten (geringe Stabilität) kommen beim Nebenbei-Hören öfter. */
const SHAKY_DAYS = 7;

/** Nächste Karte: gewichtet zufällig, nie zweimal dieselbe hintereinander (wenn es anders geht). */
export function nextListen(
  groups: readonly ListenGroup[],
  rng: Rng,
  last: ListenPick | null,
): ListenPick | null {
  const picks: ListenPick[] = [];
  const weights: number[] = [];
  groups.forEach((group, g) => {
    group.config.items.forEach((item, i) => {
      picks.push({ group: g, item });
      weights.push(Math.max(0, group.weights[i] ?? 1));
    });
  });
  if (picks.length === 0) return null;
  const repeat = (p: ListenPick) => p.group === last?.group && p.item === last.item;
  const allowed = picks.map((p, i) => (weights[i] ?? 0) > 0 && (picks.length === 1 || !repeat(p)));
  const usable = picks.filter((_, i) => allowed[i]);
  if (usable.length === 0) return picks[0] ?? null;
  return rng.weighted(
    usable,
    weights.filter((_, i) => allowed[i]),
  );
}

/**
 * Eine Einheit: Einstellung der Lektion mit den meisten Karten (sie mischt alles der Einheit),
 * neue Karten dreifach gewichtet.
 */
export function lessonListenGroup(
  lessons: readonly LessonSpec[],
  newItems: readonly ItemKey[],
  defaultVoice: PitchedVoice,
): ListenGroup | null {
  const usable = lessons.filter((l) => !l.exam && canListen(l.exercise) && l.items.length > 0);
  const widest = usable.reduce<LessonSpec | null>(
    (best, l) => (!best || l.items.length >= best.items.length ? l : best),
    null,
  );
  if (!widest) return null;
  const fresh = new Set(newItems);
  return {
    exercise: widest.exercise,
    config: {
      items: widest.items,
      voices: widest.voices === 'default' ? [defaultVoice] : widest.voices,
      register: widest.register,
      ...(widest.answerItems ? { answerItems: widest.answerItems } : {}),
      ...(widest.params ? { params: widest.params } : {}),
    },
    weights: widest.items.map((item) => (fresh.has(item) ? NEW_WEIGHT : 1)),
  };
}

/** Alles, was man schon kennt: Karten nach Übung und Einstellung gruppiert, wackelige öfter. */
export function cardListenGroups(
  cards: readonly SrsCard[],
  defaultVoice: PitchedVoice,
): ListenGroup[] {
  const groups = new Map<string, { exercise: ExerciseId; cards: SrsCard[] }>();
  for (const card of cards) {
    if (card.paused || !canListen(card.exercise)) continue;
    const key = `${card.exercise}|${JSON.stringify(card.params ?? {})}`;
    const group = groups.get(key) ?? { exercise: card.exercise, cards: [] };
    group.cards.push(card);
    groups.set(key, group);
  }
  return [...groups.values()]
    .sort((a, b) => a.exercise.localeCompare(b.exercise))
    .map(({ exercise, cards: list }) => {
      const params = list[0]?.params ?? null;
      return {
        exercise,
        config: {
          items: list.map((c) => c.item),
          voices: [defaultVoice],
          register: 'normal',
          ...(params ? { params } : {}),
        },
        weights: list.map((c) => (c.stability < SHAKY_DAYS ? 2 : 1)),
      };
    });
}
