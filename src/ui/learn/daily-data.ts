import type { PitchedVoice } from '@/audio/types';
import { COURSES } from '@/content/courses';
import { db, type AttemptRecord, type CardRecord } from '@/data/db';
import type { SessionSpec } from '@/exercises/runner/session';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import type { ItemKey } from '@/exercises/types';
import { createRng } from '@/generators/rng';
import { contrastPairs, type ConfusionEvent, type ConfusionPair } from '@/learning/confusion';
import { unitItems } from '@/learning/courses/lessons';
import type { UnitDef } from '@/learning/courses/types';
import {
  planDaily,
  secondsPerQuestion,
  WEAK_WINDOW,
  type DailyPlan,
  type PlannerCard,
} from '@/learning/daily';
import { cardGroup, dailySessionSpec, type DailyGroupConfig } from '@/learning/daily-spec';
import { retrievability } from '@/learning/srs/srs';
import { availableUnits } from './catalog';

const DAY_MS = 24 * 60 * 60 * 1000;
/** So weit zurück zählen Versuche für Schwächen, Verwechslungen und Tempo. */
const HISTORY_DAYS = 120;

/** Einheit, in der eine Karte gelernt wurde (für Klangfarben und Lage im Tagestraining). */
function unitOf(courseId: string | null, item: ItemKey): UnitDef | null {
  const courses = courseId ? COURSES.filter((c) => c.id === courseId) : COURSES;
  let fallback: UnitDef | null = null;
  for (const course of courses) {
    for (const unit of availableUnits(course)) {
      if (unit.newItems.includes(item)) return unit;
      if (!fallback && unitItems(unit).includes(item)) fallback = unit;
    }
  }
  return fallback;
}

export function recentAttempts(now: number): Promise<AttemptRecord[]> {
  return db.attempts
    .where('at')
    .above(now - HISTORY_DAYS * DAY_MS)
    .toArray();
}

/** Verwechslungen aus den Versuchen (für Tagestraining und Kontrast-Drills). */
export function confusionEvents(attempts: readonly AttemptRecord[]): ConfusionEvent[] {
  const events: ConfusionEvent[] = [];
  for (const a of attempts) {
    if (a.confusion && hasExercise(a.exercise)) {
      events.push({
        at: a.at,
        exercise: a.exercise,
        expected: a.confusion.expected,
        given: a.confusion.given,
      });
    }
  }
  return events;
}

export async function loadContrastPairs(now = Date.now(), limit = 5): Promise<ConfusionPair[]> {
  return contrastPairs(confusionEvents(await recentAttempts(now)), now, limit);
}

export interface DailyTraining {
  plan: DailyPlan;
  spec: SessionSpec | null;
  /** Lernkarten insgesamt (ohne pausierte). */
  cards: number;
}

/** Stellt das Tagestraining aus Lernkarten und Verlauf zusammen. */
export async function loadDailyTraining(input: {
  minutes: number;
  defaultVoice: PitchedVoice;
  now: number;
  seed: number;
  /** Gesangskarten mitnehmen (Einstellung „Singen im Tagestraining“, Standard: ja). */
  singing?: boolean;
}): Promise<DailyTraining> {
  const { now } = input;
  const [cards, attempts] = await Promise.all([db.cards.toArray(), recentAttempts(now)]);
  const usable = cards.filter(
    (c) =>
      hasExercise(c.exercise) &&
      (input.singing !== false || exerciseLogic(c.exercise).answerMode !== 'sing'),
  );

  const history = new Map<ItemKey, boolean[]>();
  for (const a of [...attempts].sort((x, y) => y.at - x.at)) {
    if (a.retry) continue;
    const list = history.get(a.item) ?? [];
    if (list.length < WEAK_WINDOW) list.push(a.correct);
    history.set(a.item, list);
  }

  const groupOf = new Map<ItemKey, string>();
  const byGroup = new Map<string, CardRecord[]>();
  const planner: PlannerCard[] = usable.map((card) => {
    const group = cardGroup(card.exercise, card.params);
    groupOf.set(card.item, group);
    byGroup.set(group, [...(byGroup.get(group) ?? []), card]);
    return {
      item: card.item,
      exercise: card.exercise,
      group,
      due: card.due,
      retrievability: retrievability(card, now),
      introducedAt: card.introducedAt,
      paused: card.paused,
    };
  });

  const rng = createRng(input.seed);
  const plan = planDaily({
    now,
    minutes: input.minutes,
    cards: planner,
    history,
    contrast: contrastPairs(confusionEvents(attempts), now),
    secondsPerQuestion: secondsPerQuestion(attempts),
    rng,
  });

  const configs = new Map<string, DailyGroupConfig>();
  const configFor = (group: string): DailyGroupConfig | null => {
    const cached = configs.get(group);
    if (cached) return cached;
    const members = byGroup.get(group);
    const first = members?.[0];
    if (!members || !first) return null;
    const unit = unitOf(first.courseId, first.item);
    const config: DailyGroupConfig = {
      exercise: first.exercise,
      voices: unit?.fixed?.voices ?? [input.defaultVoice],
      register: unit?.fixed?.register ?? 'normal',
      params: first.params,
      known: members.map((c) => c.item),
    };
    configs.set(group, config);
    return config;
  };

  const spec = dailySessionSpec(
    plan,
    (block) => {
      const item = block.pair ? block.pair[0] : block.items[0];
      const group = item ? groupOf.get(item) : undefined;
      return group ? configFor(group) : null;
    },
    input.seed,
  );
  return { plan, spec, cards: usable.filter((c) => !c.paused).length };
}

/** Fragen in einem Kontrast-Drill. */
export const CONTRAST_DRILL_QUESTIONS = 8;

export interface ContrastDrill {
  spec: SessionSpec;
  /** Hörphase: beide Karten abwechselnd. */
  hearing: readonly ItemKey[];
}

/** Kurzer Drill nur mit zwei verwechselten Karten (Antworten: nur diese beiden). */
export async function loadContrastDrill(input: {
  exercise: string;
  a: ItemKey;
  b: ItemKey;
  defaultVoice: PitchedVoice;
  seed: number;
}): Promise<ContrastDrill | null> {
  const { exercise, a, b } = input;
  if (a === b || !hasExercise(exercise)) return null;
  const logic = exerciseLogic(exercise);
  if (!logic.isItem(a) || !logic.isItem(b)) return null;
  const card = (await db.cards.get(a)) ?? (await db.cards.get(b));
  const unit = unitOf(card?.courseId ?? null, a);
  const params = card?.params ?? unit?.params ?? null;
  return {
    spec: {
      parts: [
        {
          exercise,
          config: {
            items: [a, b],
            answerItems: [a, b],
            voices: unit?.fixed?.voices ?? [input.defaultVoice],
            register: unit?.fixed?.register ?? 'normal',
            ...(params ? { params } : {}),
          },
        },
      ],
      count: CONTRAST_DRILL_QUESTIONS,
      seed: input.seed,
      retryWrong: true,
      passAt: 0,
      tempo: false,
      rtGoalMs: null,
      maxReplays: null,
      allowSlower: true,
    },
    hearing: [a, b, a, b],
  };
}
