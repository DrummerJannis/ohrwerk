import { useCallback, useEffect, useRef } from 'react';
import { finishSession, startSession } from '@/data/repos';

const NO_OUTCOME = { questions: 0, correct: 0, accuracy: null, passed: null };

/**
 * Übungszeit im Liederbuch: eine Sitzung ohne Fragen, beendet beim Schließen oder am Ende des
 * Liedes. Gibt zurück, womit das Lied als geschafft gilt.
 */
export function useSongSession(): () => void {
  const session = useRef<{ id: number | null; done: boolean }>({ id: null, done: false });
  useEffect(() => {
    const current = { id: null as number | null, done: false, closed: false };
    session.current = current;
    void startSession({ type: 'songbook' }).then((id) => {
      current.id = id;
      // Schon fertig oder geschlossen, bevor die Sitzung stand: gleich abschließen.
      if (current.done) void finishSession(id, { ...NO_OUTCOME, passed: true });
      else if (current.closed) void finishSession(id, NO_OUTCOME);
    });
    return () => {
      current.closed = true;
      if (current.id !== null && !current.done) void finishSession(current.id, NO_OUTCOME);
    };
  }, []);
  return useCallback(() => {
    const s = session.current;
    if (s.done) return;
    s.done = true;
    if (s.id !== null) void finishSession(s.id, { ...NO_OUTCOME, passed: true });
  }, []);
}
