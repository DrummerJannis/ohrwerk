import type { PrimedQuery } from '@/data/primed';
import { dayKey } from '@/learning/streak';
import { songsQuery } from '@/pages/songbook/song-refresh';
import { useSettings } from '@/state/settings-store';
import { dailyOverviewQuery } from '@/ui/learn/daily-data';
import { earDayQuery } from '@/ui/learn/ear-day-data';
import {
  lastActivityQuery,
  practiceDaysQuery,
  progressQuery,
  recentLessonsQuery,
} from '@/ui/learn/use-learning';
import { routeLoader } from '@/ui/motion/route-data';

/** Ab so vielen Lektionen sind die Erklärungen unten auf der Startseite eingeklappt. */
export const START_RECENT_LESSONS = 3;

/**
 * Was die Startseite aus der Datenbank zeigt, mit denselben Einstellungen wie auf der Seite (D-189):
 * Tagesplatte und Sicherungs-Erinnerung, „Weiter lernen“, Tagestraining, Lieder und „Im Alltag“.
 */
export function startQueries(now: Date = new Date()): PrimedQuery<unknown>[] {
  const settings = useSettings.getState();
  const day = dayKey(now);
  return [
    practiceDaysQuery,
    progressQuery,
    lastActivityQuery,
    recentLessonsQuery(START_RECENT_LESSONS),
    dailyOverviewQuery({
      day,
      minutes: settings.dailyMinutes,
      defaultVoice: settings.defaultVoice,
      singing: settings.singInDaily,
      excludedCourses: settings.dailyExcludedCourses,
      excludedTopics: settings.dailyExcludedTopics,
    }),
    songsQuery,
    ...(settings.dailyHelpers ? [earDayQuery(day)] : []),
  ];
}

export const startLoader = routeLoader(() => startQueries());
