import type { AttemptRecord, DailyRecord } from '@/data/db';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { previousDay } from '@/learning/streak';
import type { IntervalDirection, IntervalId } from '@/theory/intervals';

/** Auswertungen für die Statistikseite (rein, testbar). */

export interface DayMinutes {
  day: string;
  minutes: number;
  lessons: number;
}

/** Die letzten `count` Tage bis heute (älteste zuerst), fehlende Tage mit 0. */
export function lastDays(days: readonly DailyRecord[], today: string, count = 7): DayMinutes[] {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const keys: string[] = [];
  let cursor = today;
  for (let i = 0; i < count; i++) {
    keys.unshift(cursor);
    cursor = previousDay(cursor);
  }
  return keys.map((day) => {
    const record = byDay.get(day);
    return {
      day,
      minutes: Math.round((record?.seconds ?? 0) / 60),
      lessons: record?.lessons ?? 0,
    };
  });
}

export interface Totals {
  minutes: number;
  questions: number;
  correct: number;
  lessons: number;
  /** Anteil richtiger Antworten oder null ohne Daten. */
  accuracy: number | null;
}

export function totals(days: readonly DailyRecord[]): Totals {
  const sum = days.reduce(
    (acc, d) => ({
      seconds: acc.seconds + d.seconds,
      questions: acc.questions + d.questions,
      correct: acc.correct + d.correct,
      lessons: acc.lessons + d.lessons,
    }),
    { seconds: 0, questions: 0, correct: 0, lessons: 0 },
  );
  return {
    minutes: Math.round(sum.seconds / 60),
    questions: sum.questions,
    correct: sum.correct,
    lessons: sum.lessons,
    accuracy: sum.questions > 0 ? sum.correct / sum.questions : null,
  };
}

export interface Cell {
  asked: number;
  correct: number;
}

export type IntervalTable = Map<IntervalId, Partial<Record<IntervalDirection, Cell>>>;

/** Trefferquote je Intervall und Richtung aus allen Versuchen beim Intervalle-Erkennen. */
export function intervalTable(attempts: readonly AttemptRecord[]): IntervalTable {
  const table: IntervalTable = new Map();
  for (const attempt of attempts) {
    if (attempt.exercise !== 'interval.identify') continue;
    const parsed = parseIntervalItem(attempt.item);
    if (!parsed) continue;
    const row = table.get(parsed.interval) ?? {};
    const cell = row[parsed.direction] ?? { asked: 0, correct: 0 };
    row[parsed.direction] = {
      asked: cell.asked + 1,
      correct: cell.correct + (attempt.correct ? 1 : 0),
    };
    table.set(parsed.interval, row);
  }
  return table;
}
