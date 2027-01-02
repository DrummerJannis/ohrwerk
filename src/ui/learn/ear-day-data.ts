import { db } from '@/data/db';
import { primedQuery, type PrimedQuery } from '@/data/primed';
import { canListen } from '@/learning/listen';
import { dayKey } from '@/learning/streak';

export interface EarDayInfo {
  /** Kurse, in denen es schon Lernkarten gibt. */
  started: Set<string>;
  /** Heute schon etwas zum Anhören geübt (wiederholt oder neu gelernt). */
  today: boolean;
}

/** Was der Block „Im Alltag“ aus der Datenbank braucht, als vorladbare Abfrage (D-189). */
export function earDayQuery(day: string): PrimedQuery<EarDayInfo> {
  return primedQuery(`ear-day:${day}`, async () => {
    const cards = await db.cards.toArray();
    const started = new Set(cards.flatMap((c) => (c.courseId ? [c.courseId] : [])));
    const today = cards.some(
      (c) =>
        !c.paused &&
        canListen(c.exercise) &&
        (c.lastReviewDay === day || dayKey(new Date(c.introducedAt)) === day),
    );
    return { started, today };
  });
}
