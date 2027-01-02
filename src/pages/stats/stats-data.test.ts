import { describe, expect, it } from 'vitest';
import { recentLessonsQuery } from '@/ui/learn/use-learning';
import { overviewQuery, STATS_RECENT_LESSONS, statsQueries, statsView } from './stats-data';

const at = (search: string) => new URL(`http://localhost/statistik${search}`);

describe('Statistik vorladen (D-189)', () => {
  it('liest den Reiter aus der Adresse, ohne oder mit Unbekanntem den Überblick', () => {
    expect(statsView(null)).toBe('ueberblick');
    expect(statsView('karten')).toBe('karten');
    expect(statsView('quatsch')).toBe('ueberblick');
  });

  it('lädt nur für den Überblick vor, die anderen Reiter laden selbst', () => {
    const keys = statsQueries(at('')).map((q) => q.key);
    expect(keys).toContain(overviewQuery.key);
    expect(keys).toContain(recentLessonsQuery(STATS_RECENT_LESSONS).key);
    expect(statsQueries(at('?ansicht=quatsch')).map((q) => q.key)).toEqual(keys);
    expect(statsQueries(at('?ansicht=details'))).toEqual([]);
    expect(statsQueries(at('?ansicht=kurse'))).toEqual([]);
    expect(statsQueries(at('?ansicht=karten'))).toEqual([]);
  });
});
