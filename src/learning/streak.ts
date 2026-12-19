/** Kalendertag in Ortszeit als 'JJJJ-MM-TT'. */
export function dayKey(date: Date): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

/** Vortag (über Monats- und Jahresgrenzen, unabhängig von Sommerzeit). */
export function previousDay(key: string): string {
  const date = parseDay(key);
  date.setDate(date.getDate() - 1);
  return dayKey(date);
}

export interface Streak {
  /** Tage in Folge mit mindestens einer Lektion, bis heute oder gestern. */
  days: number;
  activeToday: boolean;
}

/**
 * Streak: Tage in Folge mit Aktivität. Ist heute noch nichts passiert, zählt die Serie bis
 * gestern weiter (sie reißt erst, wenn auch heute nichts kommt).
 */
export function computeStreak(activeDays: Iterable<string>, today: string): Streak {
  const days = new Set(activeDays);
  const activeToday = days.has(today);
  let cursor = activeToday ? today : previousDay(today);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = previousDay(cursor);
  }
  return { days: count, activeToday };
}

export interface WeekDay {
  /** 'JJJJ-MM-TT' */
  day: string;
  active: boolean;
  isToday: boolean;
}

/** Die letzten sieben Kalendertage bis `today` (ältester zuerst) mit ihrem Lern-Status. */
export function lastWeek(activeDays: Iterable<string>, today: string): WeekDay[] {
  const active = new Set(activeDays);
  const keys = [today];
  while (keys.length < 7) keys.unshift(previousDay(keys[0] ?? today));
  return keys.map((day) => ({ day, active: active.has(day), isToday: day === today }));
}

/** Wochentag eines Tagesschlüssels: 0 = Sonntag … 6 = Samstag. */
export function weekdayOf(key: string): number {
  return parseDay(key).getDay();
}

export const DAILY_GOALS = [1, 2, 3, 5] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

export interface GoalProgress {
  done: number;
  goal: number;
  reached: boolean;
  /** 0–1 für Fortschrittsanzeigen. */
  ratio: number;
}

export function goalProgress(done: number, goal: number): GoalProgress {
  const safeGoal = Math.max(1, goal);
  return { done, goal: safeGoal, reached: done >= safeGoal, ratio: Math.min(1, done / safeGoal) };
}
