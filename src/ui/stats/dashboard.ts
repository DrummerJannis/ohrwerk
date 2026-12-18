import type {
  AttemptRecord,
  CardRecord,
  DailyRecord,
  ExamRecord,
  LessonResultRecord,
  SessionRecord,
} from '@/data/db';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import type { UnitProgressData } from '@/learning/courses/types';
import { isDue } from '@/learning/srs/srs';
import { dayKey } from '@/learning/streak';
import { median, type TimingStats } from '@/theory/timing';

/** Auswertungen für das Dashboard der Statistikseite (rein, testbar). */

function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

/** Tag `n` Tage nach (oder vor) `key`, unabhängig von Sommerzeit. */
export function addDays(key: string, n: number): string {
  const date = parseDay(key);
  date.setDate(date.getDate() + n);
  return dayKey(date);
}

/** Montag der Woche, in der `key` liegt. */
export function weekStart(key: string): string {
  const offset = (parseDay(key).getDay() + 6) % 7;
  return addDays(key, -offset);
}

const dayOf = (at: number) => dayKey(new Date(at));

/* ---------------------------------------------------------------- Wochen */

export interface WeekBucket {
  /** Montag der Woche. */
  week: string;
  minutes: number;
  questions: number;
  correct: number;
  /** Anteil richtiger Antworten oder null ohne Fragen. */
  accuracy: number | null;
  lessons: number;
}

/** Die letzten `weeks` Kalenderwochen bis heute (älteste zuerst), leere Wochen mit 0. */
export function weeklyHistory(
  days: readonly DailyRecord[],
  today: string,
  weeks = 12,
): WeekBucket[] {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    week: addDays(first, 7 * i),
    seconds: 0,
    questions: 0,
    correct: 0,
    lessons: 0,
  }));
  const index = new Map(buckets.map((b, i) => [b.week, i]));
  for (const d of days) {
    if (d.day > today) continue;
    const bucket = buckets[index.get(weekStart(d.day)) ?? -1];
    if (!bucket) continue;
    bucket.seconds += d.seconds;
    bucket.questions += d.questions;
    bucket.correct += d.correct;
    bucket.lessons += d.lessons;
  }
  return buckets.map((b) => ({
    week: b.week,
    minutes: Math.round(b.seconds / 60),
    questions: b.questions,
    correct: b.correct,
    accuracy: b.questions > 0 ? b.correct / b.questions : null,
    lessons: b.lessons,
  }));
}

export interface PeriodSummary {
  /** Erster und letzter Tag (einschließlich). */
  from: string;
  until: string;
  minutes: number;
  activeDays: number;
  questions: number;
  accuracy: number | null;
  lessons: number;
  /** Bestandene Meilensteine. */
  milestones: number;
  /** Abgeschlossene Einheiten. */
  units: number;
  /** Neu eingeführte Lernkarten. */
  newCards: number;
  /** Prüfungen und Probeläufe. */
  exams: number;
}

export interface WeekReview {
  current: PeriodSummary;
  previous: PeriodSummary;
}

export interface ReviewInput {
  days: readonly DailyRecord[];
  results: readonly LessonResultRecord[];
  cards: readonly Pick<CardRecord, 'introducedAt'>[];
  exams: readonly Pick<ExamRecord, 'day'>[];
  progress: readonly Pick<UnitProgressData, 'completedAt'>[];
}

function summarize(input: ReviewInput, from: string, until: string): PeriodSummary {
  const inRange = (day: string) => day >= from && day <= until;
  let seconds = 0;
  let activeDays = 0;
  let questions = 0;
  let correct = 0;
  let lessons = 0;
  for (const d of input.days) {
    if (!inRange(d.day)) continue;
    seconds += d.seconds;
    questions += d.questions;
    correct += d.correct;
    lessons += d.lessons;
    if (d.seconds > 0 || d.questions > 0 || d.lessons > 0) activeDays += 1;
  }
  return {
    from,
    until,
    minutes: Math.round(seconds / 60),
    activeDays,
    questions,
    accuracy: questions > 0 ? correct / questions : null,
    lessons,
    milestones: input.results.filter(
      (r) => r.passed && r.lessonId === 'meilenstein' && inRange(r.day),
    ).length,
    units: input.progress.filter((p) => p.completedAt !== null && inRange(dayOf(p.completedAt)))
      .length,
    newCards: input.cards.filter((c) => inRange(dayOf(c.introducedAt))).length,
    exams: input.exams.filter((e) => inRange(e.day)).length,
  };
}

/** Rückblick: die letzten 7 Tage (bis heute) und die 7 Tage davor. */
export function weekReview(input: ReviewInput, today: string): WeekReview {
  const from = addDays(today, -6);
  return {
    current: summarize(input, from, today),
    previous: summarize(input, addDays(from, -7), addDays(from, -1)),
  };
}

/* ----------------------------------------------------------------- Kurse */

export interface CourseNumbers {
  questions: number;
  correct: number;
  accuracy: number | null;
  /** Median der Lektions-Mediane (ms) oder null. */
  medianRtMs: number | null;
  /** Bestandene Lektionen (ohne Wiederholungen derselben Lektion nicht unterschieden). */
  passed: number;
  lastAt: number | null;
}

/** Zahlen je Kurs aus Sitzungen (Fragen, Treffer) und Lektionsergebnissen (Tempo). */
export function courseNumbers(
  sessions: readonly SessionRecord[],
  results: readonly LessonResultRecord[],
): Map<string, CourseNumbers> {
  const map = new Map<string, CourseNumbers & { rts: number[] }>();
  const entry = (id: string) => {
    let e = map.get(id);
    if (!e) {
      e = {
        questions: 0,
        correct: 0,
        accuracy: null,
        medianRtMs: null,
        passed: 0,
        lastAt: null,
        rts: [],
      };
      map.set(id, e);
    }
    return e;
  };
  for (const s of sessions) {
    if (s.courseId === null || s.questions === 0) continue;
    const e = entry(s.courseId);
    e.questions += s.questions;
    e.correct += s.correct;
    e.lastAt = Math.max(e.lastAt ?? 0, s.endedAt ?? s.startedAt);
  }
  for (const r of results) {
    const e = entry(r.courseId);
    if (r.medianRtMs !== null) e.rts.push(r.medianRtMs);
    if (r.passed) e.passed += 1;
    e.lastAt = Math.max(e.lastAt ?? 0, r.at);
  }
  const out = new Map<string, CourseNumbers>();
  for (const [id, { rts, ...e }] of map) {
    out.set(id, {
      ...e,
      accuracy: e.questions > 0 ? e.correct / e.questions : null,
      medianRtMs: median(rts),
    });
  }
  return out;
}

/* ---------------------------------------------------------------- Karten */

/** So viele der letzten Versuche zählen für die aktuelle Trefferquote einer Karte. */
export const RECENT_WINDOW = 20;

export interface ItemStat {
  item: ItemKey;
  exercise: ExerciseId;
  asked: number;
  correct: number;
  /** Die letzten RECENT_WINDOW Versuche. */
  recentAsked: number;
  recentCorrect: number;
  lastAt: number;
  /** Median der Reaktionszeit richtiger Antworten (ms) oder null. */
  medianRtMs: number | null;
}

/** Zahlen je Karte (ohne Wiederholungen innerhalb einer Sitzung). */
export function itemStats(attempts: readonly AttemptRecord[]): Map<ItemKey, ItemStat> {
  const groups = new Map<ItemKey, AttemptRecord[]>();
  for (const a of attempts) {
    if (a.retry) continue;
    const list = groups.get(a.item);
    if (list) list.push(a);
    else groups.set(a.item, [a]);
  }
  const out = new Map<ItemKey, ItemStat>();
  for (const [item, list] of groups) {
    list.sort((x, y) => x.at - y.at);
    const recent = list.slice(-RECENT_WINDOW);
    const last = list[list.length - 1];
    if (!last) continue;
    out.set(item, {
      item,
      exercise: last.exercise,
      asked: list.length,
      correct: list.filter((a) => a.correct).length,
      recentAsked: recent.length,
      recentCorrect: recent.filter((a) => a.correct).length,
      lastAt: last.at,
      medianRtMs: median(
        list.flatMap((a) => (a.correct && a.rtMs !== null && a.rtMs > 0 ? [a.rtMs] : [])),
      ),
    });
  }
  return out;
}

/** Aktuelle Trefferquote einer Karte (letzte Versuche). */
export function recentRate(stat: Pick<ItemStat, 'recentAsked' | 'recentCorrect'>): number {
  return stat.recentAsked > 0 ? stat.recentCorrect / stat.recentAsked : 0;
}

/** Ab dieser aktuellen Trefferquote zählt eine Karte als Stärke, darunter als Schwäche. */
export const STRENGTH_SPLIT = 0.85;

export interface StrengthsAndWeaknesses {
  strengths: ItemStat[];
  weaknesses: ItemStat[];
}

/**
 * Stärken (sicherste Karten) und Schwächen (unsicherste Karten) mit mindestens `min`
 * Versuchen. Beide Listen sind getrennt: Eine Karte ist entweder das eine oder das andere.
 */
export function strengthsAndWeaknesses(
  stats: Iterable<ItemStat>,
  { min = 5, count = 5 }: { min?: number; count?: number } = {},
): StrengthsAndWeaknesses {
  const known = [...stats].filter((s) => s.recentAsked >= min);
  const byRate = (dir: 1 | -1) => (a: ItemStat, b: ItemStat) =>
    dir * (recentRate(a) - recentRate(b)) ||
    b.recentAsked - a.recentAsked ||
    a.item.localeCompare(b.item);
  return {
    strengths: known
      .filter((s) => recentRate(s) >= STRENGTH_SPLIT)
      .sort(byRate(-1))
      .slice(0, count),
    weaknesses: known
      .filter((s) => recentRate(s) < STRENGTH_SPLIT)
      .sort(byRate(1))
      .slice(0, count),
  };
}

export interface CardRow {
  item: ItemKey;
  exercise: ExerciseId;
  courseId: string | null;
  asked: number;
  /** Aktuelle Trefferquote (letzte Versuche) oder null ohne Versuch. */
  rate: number | null;
  lastReview: number | null;
  due: number;
  isDue: boolean;
  paused: boolean;
}

export function cardRows(
  cards: readonly CardRecord[],
  stats: ReadonlyMap<ItemKey, ItemStat>,
  now: number,
): CardRow[] {
  return cards.map((card) => {
    const stat = stats.get(card.item);
    return {
      item: card.item,
      exercise: card.exercise,
      courseId: card.courseId,
      asked: stat?.asked ?? 0,
      rate: stat && stat.recentAsked > 0 ? recentRate(stat) : null,
      lastReview: card.lastReview ?? stat?.lastAt ?? null,
      due: card.due,
      isDue: isDue(card, now),
      paused: card.paused,
    };
  });
}

export type CardSort = 'due' | 'weak' | 'recent';

/** Sortiert Kartenzeilen: fällig zuerst, schwächste zuerst oder zuletzt geübt zuerst. */
export function sortCardRows(rows: readonly CardRow[], by: CardSort): CardRow[] {
  const tie = (a: CardRow, b: CardRow) => a.item.localeCompare(b.item);
  const sorted = [...rows];
  switch (by) {
    case 'due':
      // Pausierte Karten ans Ende, sonst nach Fälligkeit.
      return sorted.sort(
        (a, b) => Number(a.paused) - Number(b.paused) || a.due - b.due || tie(a, b),
      );
    case 'weak':
      return sorted.sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2) || b.asked - a.asked || tie(a, b));
    case 'recent':
      return sorted.sort((a, b) => (b.lastReview ?? 0) - (a.lastReview ?? 0) || tie(a, b));
  }
}

/* ---------------------------------------------------------- Verwechslungen */

export interface ExerciseCount {
  exercise: ExerciseId;
  count: number;
}

/** Übungen mit Verwechslungen, die häufigste zuerst. */
export function confusionExercises(attempts: readonly AttemptRecord[]): ExerciseCount[] {
  const counts = new Map<ExerciseId, number>();
  for (const a of attempts) {
    if (!a.confusion || a.confusion.expected === a.confusion.given) continue;
    counts.set(a.exercise, (counts.get(a.exercise) ?? 0) + 1);
  }
  return [...counts]
    .map(([exercise, count]) => ({ exercise, count }))
    .sort((a, b) => b.count - a.count || a.exercise.localeCompare(b.exercise));
}

export interface ConfusionGrid {
  /** Zeilen: was erklang; Spalten: was du geantwortet hast (dieselbe Liste). */
  items: ItemKey[];
  /** cells[zeile][spalte] = Anzahl; die Diagonale bleibt 0. */
  cells: number[][];
  max: number;
  /** Alle Verwechslungen der Übung, auch die außerhalb des Rasters. */
  total: number;
  shown: number;
}

const naturalOrder = (a: string, b: string) =>
  a.localeCompare(b, 'de', { numeric: true, sensitivity: 'variant' });

/** Verwechslungsraster einer Übung mit den `limit` am häufigsten beteiligten Karten. */
export function confusionGrid(
  attempts: readonly AttemptRecord[],
  exercise: ExerciseId,
  limit = 8,
): ConfusionGrid {
  const pairs: { expected: ItemKey; given: ItemKey }[] = [];
  const involvement = new Map<ItemKey, number>();
  for (const a of attempts) {
    if (a.exercise !== exercise || !a.confusion) continue;
    const { expected, given } = a.confusion;
    if (expected === given) continue;
    pairs.push({ expected, given });
    involvement.set(expected, (involvement.get(expected) ?? 0) + 1);
    involvement.set(given, (involvement.get(given) ?? 0) + 1);
  }
  const items = [...involvement]
    .sort((a, b) => b[1] - a[1] || naturalOrder(a[0], b[0]))
    .slice(0, limit)
    .map(([item]) => item)
    .sort(naturalOrder);
  const index = new Map(items.map((item, i) => [item, i]));
  const cells = items.map(() => items.map(() => 0));
  let shown = 0;
  for (const { expected, given } of pairs) {
    const row = cells[index.get(expected) ?? -1];
    const col = index.get(given);
    if (!row || col === undefined) continue;
    row[col] = (row[col] ?? 0) + 1;
    shown += 1;
  }
  return { items, cells, max: Math.max(0, ...cells.flat()), total: pairs.length, shown };
}

/* ------------------------------------------------- Reaktionszeit und Timing */

export interface WeekValue {
  week: string;
  /** Wert der Woche oder null ohne Daten. */
  value: number | null;
  count: number;
}

function weekSlots(today: string, weeks: number): string[] {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, i) => addDays(first, 7 * i));
}

/** Median der Reaktionszeit richtiger Antworten je Woche (ohne Wiederholungen). */
export function weeklyReactionTime(
  attempts: readonly AttemptRecord[],
  today: string,
  weeks = 12,
): WeekValue[] {
  const slots = weekSlots(today, weeks);
  const values = new Map<string, number[]>(slots.map((w) => [w, []]));
  for (const a of attempts) {
    if (a.retry || !a.correct || a.rtMs === null || a.rtMs <= 0) continue;
    values.get(weekStart(a.day))?.push(a.rtMs);
  }
  return slots.map((week) => {
    const list = values.get(week) ?? [];
    return { week, value: median(list), count: list.length };
  });
}

export interface TimingWeek {
  week: string;
  /** Median der Streuung (ms) je Durchgang oder null. */
  sdMs: number | null;
  /** Median der mittleren Abweichung (ms, negativ = du eilst) oder null. */
  meanMs: number | null;
  count: number;
}

/** Timing-Präzision je Woche aus getappten Durchgängen. */
export function timingHistory(
  attempts: readonly AttemptRecord[],
  statsOf: (attempt: AttemptRecord) => TimingStats | null,
  today: string,
  weeks = 12,
): TimingWeek[] {
  const slots = weekSlots(today, weeks);
  const values = new Map<string, TimingStats[]>(slots.map((w) => [w, []]));
  for (const a of attempts) {
    if (a.retry) continue;
    const list = values.get(weekStart(a.day));
    if (!list) continue;
    const stats = statsOf(a);
    if (stats && stats.count >= 2) list.push(stats);
  }
  return slots.map((week) => {
    const list = values.get(week) ?? [];
    return {
      week,
      sdMs: median(list.map((s) => s.sdMs)),
      meanMs: median(list.map((s) => s.meanMs)),
      count: list.length,
    };
  });
}

/** Übungen mit Versuchen, die häufigste zuerst. */
export function practicedExercises(attempts: readonly AttemptRecord[]): ExerciseCount[] {
  const counts = new Map<ExerciseId, number>();
  for (const a of attempts) {
    if (a.retry) continue;
    counts.set(a.exercise, (counts.get(a.exercise) ?? 0) + 1);
  }
  return [...counts]
    .map(([exercise, count]) => ({ exercise, count }))
    .sort((a, b) => b.count - a.count || a.exercise.localeCompare(b.exercise));
}
