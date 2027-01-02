import { useEffect, useState } from 'react';
import { loadPrimed, onPrimedChange, peekPrimed, type PrimedQuery } from '@/data/primed';

interface Loaded<T> {
  key: string;
  value: T | undefined;
  error?: Error;
}

/**
 * Für schwere Abfragen (D-189): beginnt wie `usePrimedQuery` mit dem vorgeladenen Ergebnis, liest
 * aber nicht live mit, sondern lädt einmal und nach jeder Änderung in der Datenbank neu. So nimmt
 * die Seite eine schon laufende Abfrage des Routers oder ein frisch gemerktes Ergebnis mit, statt
 * die vielen Antworten ein zweites Mal zu lesen. Gedacht für Seiten, auf denen sich beim Ansehen
 * kaum etwas ändert (Start, Üben). Fehler landen wie bei `useLiveQuery` in der Fehlergrenze.
 */
export function usePrimedValue<T>(query: PrimedQuery<T>): T | undefined {
  const [loaded, setLoaded] = useState<Loaded<T>>(() => ({
    key: query.key,
    value: peekPrimed(query),
  }));
  const { key } = query;
  useEffect(() => {
    let cancelled = false;
    let loading = false;
    let again = false;
    const load = () => {
      if (loading) {
        again = true;
        return;
      }
      loading = true;
      const done = () => {
        loading = false;
        if (again && !cancelled) {
          again = false;
          load();
        }
      };
      loadPrimed(query).then(
        (value) => {
          if (!cancelled)
            setLoaded((was) => (was.key === key && was.value === value ? was : { key, value }));
          done();
        },
        (error: unknown) => {
          if (!cancelled) {
            const failure = error instanceof Error ? error : new Error(String(error));
            setLoaded((was) => ({ ...was, error: failure }));
          }
          done();
        },
      );
    };
    load();
    const off = onPrimedChange(load);
    return () => {
      cancelled = true;
      off();
    };
    // Der Schlüssel steht für die Abfrage samt Parametern; das Objekt entsteht bei jedem Aufruf neu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (loaded.error !== undefined) throw loaded.error;
  // Mit neuen Parametern bleibt der alte Stand stehen, bis der neue da ist (wie bei useLiveQuery).
  return loaded.key === key ? loaded.value : (peekPrimed(query) ?? loaded.value);
}
