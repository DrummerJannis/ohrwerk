import { useLiveQuery } from 'dexie-react-hooks';
import { peekPrimed, runPrimed, type PrimedQuery } from '@/data/primed';

/**
 * Live-Abfrage, die mit dem vorgeladenen Ergebnis beginnt (D-189): Hat der Router die Daten vor
 * dem Seitenwechsel geholt, steht die Seite schon im ersten Bild fertig da. Sonst wie
 * `useLiveQuery`: undefined, solange sie lädt. Andere Parameter ergeben einen anderen Schlüssel und
 * damit eine neue Abfrage.
 */
export function usePrimedQuery<T>(query: PrimedQuery<T>): T | undefined {
  return useLiveQuery(() => runPrimed(query), [query.key], peekPrimed(query));
}
