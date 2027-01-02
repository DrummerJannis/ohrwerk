import { db } from '@/data/db';
import { primedQuery } from '@/data/primed';
import { routeLoader } from '@/ui/motion/route-data';

/** Alle Messungen der Hörschwelle, älteste zuerst (für die Seite und die Statistik). */
export const thresholdsQuery = primedQuery('pitch-thresholds', () =>
  db.measurements.where('kind').equals('pitchThreshold').sortBy('at'),
);

/** Die Hörschwelle kommt mit ihren bisherigen Messungen herein (D-189). */
export const thresholdLoader = routeLoader(() => [thresholdsQuery]);
