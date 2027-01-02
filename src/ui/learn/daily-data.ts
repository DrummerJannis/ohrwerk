import type { PitchedVoice } from '@/audio/types';
import { COURSES } from '@/content/courses';
import { db, type AttemptRecord, type CardRecord } from '@/data/db';
import { loadPrimed, primedQuery, type PrimedQuery } from '@/data/primed';
import type { SessionSpec } from '@/exercises/runner/session';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { createRng } from '@/generators/rng';
import { contrastPairs, type ConfusionEvent, type ConfusionPair } from '@/learning/confusion';
import { unitItems } from '@/learning/courses/lessons';
import type { UnitDef } from '@/learning/courses/types';
import {
  planDaily,
  plannedMinutes,
  secondsPerQuestion,
  WEAK_WINDOW,
  type DailyPlan,
  type PlannerCard,
} from '@/learning/daily';
import { inDailySelection } from '@/learning/daily-filter';
import {
  cardGroup,
  dailySessionSpec,
  dailyVoices,
  type DailyGroupConfig,
} from '@/learning/daily-spec';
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

/** Verwechslungen aus den Versuchen (für Tagestraining und Kontrast-Drills), Schwanken inklusive. */
export function confusionEvents(attempts: readonly AttemptRecord[]): ConfusionEvent[] {
  const events: ConfusionEvent[] = [];
  for (const a of attempts) {
    if (!hasExercise(a.exercise)) continue;
    if (a.confusion) {
      events.push({
        at: a.at,
        exercise: a.exercise,
        expected: a.confusion.expected,
        given: a.confusion.given,
      });
    }
    // Zwischen zwei Antworten geschwankt (D-137): eine leichte Verwechslung.
    for (const w of a.wavered ?? []) {
      events.push({
        at: a.at,
        exercise: a.exercise,
        expected: w.expected,
        given: w.given,
        light: true,
      });
    }
  }
  return events;
}

export async function loadContrastPairs(now = Date.now(), limit = 5): Promise<ConfusionPair[]> {
  return contrastPairs(confusionEvents(await recentAttempts(now)), now, limit);
}

/** Ein Kurs mit Lernkarten: für die Auswahl „Heute dabei“. */
export interface DailyCourse {
  /** Kurs-ID; leer für Karten ohne Kurs (z. B. aus alten Sicherungen). */
  id: string;
  cards: number;
  included: boolean;
}

/** Ein herausgenommenes Thema, zu dem es Lernkarten gibt. */
export interface DailyTopic {
  exercise: ExerciseId;
  cards: number;
}

export interface DailyTraining {
  plan: DailyPlan;
  spec: SessionSpec | null;
  /** Lernkarten im heutigen Training (ohne pausierte und herausgenommene). */
  cards: number;
  /** Alle Lernkarten, die ins Tagestraining kommen könnten (vor der Auswahl). */
  available: number;
  /** Kurse mit Lernkarten in Kursreihenfolge. */
  courses: DailyCourse[];
  /** Herausgenommene Themen, zu denen es Karten gibt. */
  excludedTopics: DailyTopic[];
  /** Sichere Karten klingen heute auch in anderen Klangfarben. */
  variety: boolean;
}

/** Was das Tagestraining aus der Datenbank braucht (einmal laden, dann beliebig oft planen). */
export interface DailySource {
  cards: readonly CardRecord[];
  attempts: readonly AttemptRecord[];
}

export async function loadDailySource(now: number): Promise<DailySource> {
  const [cards, attempts] = await Promise.all([db.cards.toArray(), recentAttempts(now)]);
  return { cards, attempts };
}

/** Die Quelle fürs Tagestraining samt dem Zeitpunkt, zu dem sie gelesen wurde. */
export interface TimedDailySource {
  now: number;
  data: DailySource;
}

/**
 * Karten und Versuche fürs Tagestraining, vorladbar (D-189): Der Überblick auf der Startseite
 * liest sie ohnehin, das Training nimmt sie beim Öffnen gleich mit, statt erst „Lädt …“ zu zeigen,
 * und die Verwechslungen unter „Üben“ kommen aus denselben Versuchen. Schwer: Bei fleißigem Üben
 * sind das viele Tausend Antworten, gelesen wird sie deshalb nur einmal für alle drei.
 */
export const dailySourceQuery = primedQuery(
  'daily-source',
  async (): Promise<TimedDailySource> => {
    const now = Date.now();
    return { now, data: await loadDailySource(now) };
  },
  { heavy: true },
);

/** Die häufigsten Verwechslungen aus der Quelle fürs Tagestraining. */
export function contrastPairsOf(source: TimedDailySource, limit = 5): ConfusionPair[] {
  return contrastPairs(confusionEvents(source.data.attempts), source.now, limit);
}

/** Was die Startseite zum Tagestraining zeigt (dieselbe Planung wie im Training, D-138). */
export interface DailyOverview {
  /** Lernkarten im heutigen Training. */
  total: number;
  due: number;
  questions: number;
  minutes: number;
}

export interface DailyOverviewInput {
  /** Heutiger Tag: Am neuen Tag zählt neu, was fällig ist. */
  day: string;
  minutes: number;
  defaultVoice: PitchedVoice;
  singing: boolean;
  excludedCourses: readonly string[];
  excludedTopics: readonly ExerciseId[];
}

/** Überblick übers Tagestraining als vorladbare, schwere Abfrage (D-189, mit `usePrimedValue`). */
export function dailyOverviewQuery(input: DailyOverviewInput): PrimedQuery<DailyOverview> {
  const { day, minutes, defaultVoice, singing, excludedCourses, excludedTopics } = input;
  const key = JSON.stringify([
    day,
    minutes,
    defaultVoice,
    singing,
    excludedCourses,
    excludedTopics,
  ]);
  return primedQuery(
    `daily-overview:${key}`,
    async () => {
      const { now, data } = await loadPrimed(dailySourceQuery);
      const training = buildDailyTraining(data, {
        minutes,
        defaultVoice,
        singing,
        now,
        seed: 1,
        excludedCourses,
        excludedTopics,
      });
      return {
        total: training.cards,
        due: training.plan.dueTotal,
        questions: training.plan.questions,
        minutes: plannedMinutes(training.plan),
      };
    },
    { heavy: true },
  );
}

export interface DailyOptions {
  minutes: number;
  defaultVoice: PitchedVoice;
  now: number;
  seed: number;
  /** Gesangskarten mitnehmen (Einstellung „Singen im Tagestraining“, Standard: ja). */
  singing?: boolean;
  /** Kurse, die heute nicht dabei sind. */
  excludedCourses?: readonly string[];
  /** Themen (Übungsarten), die nicht ins Tagestraining kommen. */
  excludedTopics?: readonly ExerciseId[];
}

const COURSE_ORDER = new Map(COURSES.map((c, i) => [c.id, i]));

/** Stellt das Tagestraining aus geladenen Karten und Verlauf zusammen. */
export function buildDailyTraining(source: DailySource, input: DailyOptions): DailyTraining {
  const { now } = input;
  const excludedCourses = new Set(input.excludedCourses ?? []);
  const excludedTopics = new Set(input.excludedTopics ?? []);
  const candidates = source.cards.filter(
    (c) =>
      !c.paused &&
      hasExercise(c.exercise) &&
      (input.singing !== false || exerciseLogic(c.exercise).answerMode !== 'sing'),
  );

  const courseCards = new Map<string, number>();
  const topicCards = new Map<ExerciseId, number>();
  for (const card of candidates) {
    if (excludedTopics.has(card.exercise)) {
      topicCards.set(card.exercise, (topicCards.get(card.exercise) ?? 0) + 1);
      continue;
    }
    const id = card.courseId ?? '';
    courseCards.set(id, (courseCards.get(id) ?? 0) + 1);
  }
  const courses: DailyCourse[] = [...courseCards]
    .map(([id, count]) => ({ id, cards: count, included: !excludedCourses.has(id) }))
    .sort(
      (a, b) =>
        (COURSE_ORDER.get(a.id) ?? COURSES.length) - (COURSE_ORDER.get(b.id) ?? COURSES.length),
    );
  const topics: DailyTopic[] = [...topicCards]
    .map(([exercise, count]) => ({ exercise, cards: count }))
    .sort((a, b) => a.exercise.localeCompare(b.exercise));

  const usable = candidates.filter((c) =>
    inDailySelection(c, {
      excludedCourses: input.excludedCourses ?? [],
      excludedTopics: input.excludedTopics ?? [],
    }),
  );

  const history = new Map<ItemKey, boolean[]>();
  for (const a of [...source.attempts].sort((x, y) => y.at - x.at)) {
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
    contrast: contrastPairs(confusionEvents(source.attempts), now),
    secondsPerQuestion: secondsPerQuestion(source.attempts),
    rng,
  });

  const configs = new Map<string, DailyGroupConfig>();
  /** Gruppen, die heute auch in anderen Klangfarben klingen. */
  const varied = new Set<string>();
  const configFor = (group: string): DailyGroupConfig | null => {
    const cached = configs.get(group);
    if (cached) return cached;
    const members = byGroup.get(group);
    const first = members?.[0];
    if (!members || !first) return null;
    const unit = unitOf(first.courseId, first.item);
    const fixed = unit?.fixed?.voices;
    const voices =
      fixed ??
      dailyVoices(
        first.exercise,
        members.map((c) => c.stability),
        input.defaultVoice,
      );
    if (!fixed && voices.length > 1) varied.add(group);
    const config: DailyGroupConfig = {
      exercise: first.exercise,
      voices,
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
  return {
    plan,
    spec,
    cards: usable.length,
    available: candidates.length,
    courses,
    excludedTopics: topics,
    variety: spec !== null && varied.size > 0,
  };
}

/** Lädt Karten und Verlauf und stellt das Tagestraining zusammen. */
export async function loadDailyTraining(input: DailyOptions): Promise<DailyTraining> {
  return buildDailyTraining(await loadDailySource(input.now), input);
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
