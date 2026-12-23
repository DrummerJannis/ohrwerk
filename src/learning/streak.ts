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

/** Alle so viele Lerntage in Folge kommt ein Pausentag dazu (D-134). */
export const FREEZE_EVERY = 7;
/** Höchstens so viele Pausentage liegen bereit. */
export const FREEZE_MAX = 2;

export interface Streak {
  /** Tage in Folge mit mindestens einer Lektion, bis heute oder gestern. */
  days: number;
  activeToday: boolean;
  /**
   * Verpasste Tage, die ein Pausentag gerettet hat (nur in der laufenden Serie). Sie halten die
   * Serie, zählen aber nicht mit.
   */
  protectedDays: string[];
  /** Bereitliegende Pausentage (0 bis FREEZE_MAX). */
  freezes: number;
  /** Lerntage bis zum nächsten Pausentag; null, wenn der Vorrat voll ist. */
  untilFreeze: number | null;
}

/** Folgetag (über Monats- und Jahresgrenzen, unabhängig von Sommerzeit). */
export function nextDay(key: string): string {
  const date = parseDay(key);
  date.setDate(date.getDate() + 1);
  return dayKey(date);
}

/**
 * Streak: Tage in Folge mit Aktivität. Ist heute noch nichts passiert, zählt die Serie bis
 * gestern weiter (sie reißt erst, wenn auch heute nichts kommt).
 *
 * Pausentage (D-134): Alle sieben Lerntage in Folge kommt einer dazu, höchstens zwei liegen
 * bereit. Fehlt ein ganzer Tag, springt einer ein: Die Serie hält, der Tag zählt nicht mit.
 * Alles ergibt sich aus den Lerntagen selbst, es wird nichts zusätzlich gespeichert.
 */
export function computeStreak(activeDays: Iterable<string>, today: string): Streak {
  const days = new Set(activeDays);
  const first = [...days].filter((d) => d <= today).sort()[0];
  let count = 0;
  let freezes = 0;
  let sinceFreeze = 0;
  let protectedDays: string[] = [];
  if (first !== undefined) {
    for (let day = first; day <= today; day = nextDay(day)) {
      if (days.has(day)) {
        count += 1;
        sinceFreeze += 1;
        if (sinceFreeze >= FREEZE_EVERY) {
          sinceFreeze = 0;
          freezes = Math.min(FREEZE_MAX, freezes + 1);
        }
      } else if (day === today) {
        // Heute ist noch offen.
      } else if (count > 0 && freezes > 0) {
        freezes -= 1;
        protectedDays.push(day);
      } else {
        count = 0;
        sinceFreeze = 0;
        protectedDays = [];
      }
    }
  }
  return {
    days: count,
    activeToday: days.has(today),
    protectedDays,
    freezes,
    untilFreeze: freezes >= FREEZE_MAX ? null : FREEZE_EVERY - sinceFreeze,
  };
}

/** Besondere Serienlängen für ein Extra-Wort am Lektionsende. */
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 150, 200, 250, 300, 365] as const;

/** Meilenstein bei genau dieser Serienlänge (ab 365 jedes volle Jahr), sonst null. */
export function streakMilestone(days: number): number | null {
  if ((STREAK_MILESTONES as readonly number[]).includes(days)) return days;
  if (days > 365 && days % 365 === 0) return days;
  return null;
}

export interface WeekDay {
  /** 'JJJJ-MM-TT' */
  day: string;
  active: boolean;
  isToday: boolean;
  /** Ein Pausentag hat diesen Tag gerettet. */
  protected: boolean;
}

/** Die letzten sieben Kalendertage bis `today` (ältester zuerst) mit ihrem Lern-Status. */
export function lastWeek(
  activeDays: Iterable<string>,
  today: string,
  protectedDays: Iterable<string> = [],
): WeekDay[] {
  const active = new Set(activeDays);
  const saved = new Set(protectedDays);
  const keys = [today];
  while (keys.length < 7) keys.unshift(previousDay(keys[0] ?? today));
  return keys.map((day) => ({
    day,
    active: active.has(day),
    isToday: day === today,
    protected: saved.has(day),
  }));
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
