import { EVERYDAY_TASKS, type EverydayTask } from '@/content/everyday-tasks';
import { createRng } from '@/generators/rng';

/**
 * Lernhilfen für den Alltag (D-135): Ton des Tages und Alltags-Ohr. Beides hängt nur am
 * Kalendertag: Den ganzen Tag über bleibt es gleich, am nächsten Tag kommt etwas Neues.
 */

/** Tage seit 1970 für einen Kalendertag 'JJJJ-MM-TT' (ohne Zeitzonen-Sprünge). */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

/**
 * Ton des Tages als Tonklasse (0 = c … 11 = h): von Tag zu Tag eine Quinte weiter. So kommt nie
 * zweimal derselbe Ton hintereinander, und in zwölf Tagen sind alle zwölf einmal dran.
 */
export function toneOfDay(day: string): number {
  return (((dayNumber(day) * 7) % 12) + 12) % 12;
}

/** Klingender Ton zum Ton des Tages: mittlere Lage, c¹ bis h¹. */
export function toneOfDayMidi(day: string): number {
  return 60 + toneOfDay(day);
}

/** Eine Runde: alle passenden Aufgaben in fester, zufälliger Reihenfolge (je Runde anders). */
function roundOrder(pool: readonly EverydayTask[], round: number): EverydayTask[] {
  const order = roundOrderRaw(pool, round);
  // An der Rundengrenze nicht dieselbe Aufgabe zweimal hintereinander.
  if (order.length >= 3) {
    const before = roundOrderRaw(pool, round - 1);
    const first = order[0];
    const second = order[1];
    if (first && second && first.id === before[before.length - 1]?.id) {
      order[0] = second;
      order[1] = first;
    }
  }
  return order;
}

/** Reihenfolge einer Runde ohne den Tausch an der Grenze (der berührt nur die ersten beiden). */
function roundOrderRaw(pool: readonly EverydayTask[], round: number): EverydayTask[] {
  const rng = createRng(round * 7919 + 17);
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const a = order[i];
    const b = order[j];
    if (a && b) {
      order[i] = b;
      order[j] = a;
    }
  }
  return order;
}

/**
 * Alltagsaufgabe des Tages für die begonnenen Kurse (Kurs-IDs): Tag für Tag reihum durch alle
 * passenden Aufgaben, nie zweimal dieselbe hintereinander. `skip` blättert zur nächsten.
 */
export function everydayTask(
  day: string,
  started: ReadonlySet<string>,
  skip = 0,
): EverydayTask | null {
  const pool = EVERYDAY_TASKS.filter((task) => task.course === null || started.has(task.course));
  if (pool.length === 0) return null;
  const n = dayNumber(day);
  const round = Math.floor(n / pool.length);
  const index = n - round * pool.length;
  const order = roundOrder(pool, round);
  return order[(index + Math.max(0, skip)) % pool.length] ?? null;
}

/** Ab dieser Stunde gibt es die Abendrunde: Vor dem Schlafen festigt sich Gehörtes besonders gut. */
export const EVENING_HOUR = 18;

export function isEvening(now: Date): boolean {
  return now.getHours() >= EVENING_HOUR;
}
