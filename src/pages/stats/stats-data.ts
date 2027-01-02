import { db } from '@/data/db';
import { primedQuery, type PrimedQuery } from '@/data/primed';
import { practiceDaysQuery, recentLessonsQuery } from '@/ui/learn/use-learning';
import { routeLoader } from '@/ui/motion/route-data';

export const STATS_VIEWS = ['ueberblick', 'kurse', 'details', 'karten'] as const;
export type StatsView = (typeof STATS_VIEWS)[number];

/** Reiter aus `?ansicht=…`; ohne oder mit unbekanntem Wert der Überblick. */
export function statsView(value: string | null): StatsView {
  return (STATS_VIEWS as readonly (string | null)[]).includes(value)
    ? (value as StatsView)
    : 'ueberblick';
}

/** So viele Lektionen zeigt der Überblick unten. */
export const STATS_RECENT_LESSONS = 10;

/** Tage, Lektionen, Karten, Prüfungen und Einheiten: für „Diese Woche“ und die Erfolge. */
export const overviewQuery = primedQuery('stats-overview', async () => {
  const [days, results, cards, exams, progress] = await Promise.all([
    db.daily.toArray(),
    db.lessonResults.toArray(),
    db.cards.toArray(),
    db.exams.toArray(),
    db.unitProgress.toArray(),
  ]);
  return { days, results, cards, exams, progress };
});

/** Die letzten Prüfungen, neueste zuerst. */
export const latestExamsQuery = primedQuery('stats-exams', () =>
  db.exams.orderBy('at').reverse().limit(5).toArray(),
);

/**
 * Was der Überblick oben zeigt (D-189). Stärken und Schwächen sowie die Lernkarten lesen alle
 * Versuche und kommen weiter unten: Auf sie wartet der Seitenwechsel nicht, sie kommen wie bisher
 * nach. Die anderen Reiter laden selbst.
 */
export function statsQueries(url: URL): PrimedQuery<unknown>[] {
  if (statsView(url.searchParams.get('ansicht')) !== 'ueberblick') return [];
  return [
    practiceDaysQuery,
    overviewQuery,
    latestExamsQuery,
    recentLessonsQuery(STATS_RECENT_LESSONS),
  ];
}

export const statsLoader = routeLoader(statsQueries);
