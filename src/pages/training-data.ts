import { dailySourceQuery } from '@/ui/learn/daily-data';
import { routeLoader } from '@/ui/motion/route-data';

/** Das Tagestraining kommt mit seinem Überblick herein, nicht erst mit „Lädt …“ (D-189). */
export const trainingLoader = routeLoader(() => [dailySourceQuery]);
