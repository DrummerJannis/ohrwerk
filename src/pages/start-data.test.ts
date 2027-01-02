import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/data/db';
import { forgetPrimed, peekPrimed, prime } from '@/data/primed';
import { dayKey } from '@/learning/streak';
import { useSettings } from '@/state/settings-store';
import { dailyOverviewQuery } from '@/ui/learn/daily-data';
import { earDayQuery } from '@/ui/learn/ear-day-data';
import { recentLessonsQuery } from '@/ui/learn/use-learning';
import { START_RECENT_LESSONS, startQueries } from './start-data';

beforeEach(async () => {
  // Eine neu angelegte Datenbank meldet alles als geändert: erst öffnen, dann vorladen.
  await db.open();
  forgetPrimed();
});

describe('Startseite vorladen (D-189)', () => {
  it('lädt das Tagestraining mit denselben Einstellungen wie die Seite', async () => {
    useSettings.setState({
      dailyMinutes: 15,
      singInDaily: true,
      dailyExcludedCourses: ['chords'],
      dailyHelpers: true,
    });
    const s = useSettings.getState();
    const day = dayKey(new Date());
    await prime(startQueries(), 5000);
    const overview = dailyOverviewQuery({
      day,
      minutes: s.dailyMinutes,
      defaultVoice: s.defaultVoice,
      singing: s.singInDaily,
      excludedCourses: s.dailyExcludedCourses,
      excludedTopics: s.dailyExcludedTopics,
    });
    expect(peekPrimed(overview)).toMatchObject({ total: 0 });
    expect(peekPrimed(recentLessonsQuery(START_RECENT_LESSONS))).toEqual([]);
    expect(peekPrimed(earDayQuery(day))).toBeDefined();
  });

  it('lädt „Im Alltag“ nur, wenn es eingeschaltet ist', () => {
    useSettings.setState({ dailyHelpers: false });
    const day = dayKey(new Date());
    const keys = startQueries().map((q) => q.key);
    expect(keys).not.toContain(earDayQuery(day).key);
  });
});
