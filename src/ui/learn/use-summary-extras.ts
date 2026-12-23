import { useCallback, useState } from 'react';
import { collectMistakes } from '@/exercises/runner/mistakes';
import type { SessionState, SessionSummary } from '@/exercises/runner/session';
import { NO_EXTRAS, summaryExtras, type MirrorQuery, type SummaryExtras } from './insights';

interface Finished {
  state: SessionState;
  summary: SessionSummary;
  sessionId: number | null;
}

/**
 * Extras fürs Lektionsende beim freien Üben: Die Fehler stehen sofort bereit, Spiegel und
 * Pausen-Hinweis kommen nach, sobald die Datenbank geantwortet hat.
 */
export function useSummaryExtras(): [
  SummaryExtras | null,
  (finished: Finished, query: MirrorQuery | null) => void,
] {
  const [extras, setExtras] = useState<SummaryExtras | null>(null);
  const capture = useCallback((finished: Finished, query: MirrorQuery | null) => {
    setExtras({ ...NO_EXTRAS, mistakes: collectMistakes(finished.state) });
    void summaryExtras(finished, query).then(setExtras, () => undefined);
  }, []);
  return [extras, capture];
}
