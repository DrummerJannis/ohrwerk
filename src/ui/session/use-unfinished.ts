import { useCallback, useEffect, useState } from 'react';
import {
  discardUnfinished,
  readUnfinished,
  type UnfinishedKind,
  type UnfinishedSession,
} from './unfinished';

/**
 * Der gespeicherte Stand einer unterbrochenen Lektion oder eines Tagestrainings (D-163), frisch
 * gelesen, sobald die App wieder sichtbar wird. Dazu „Verwerfen“.
 */
export function useUnfinished(kind: UnfinishedKind): [UnfinishedSession | null, () => void] {
  const [record, setRecord] = useState(() => readUnfinished(kind));

  useEffect(() => {
    const update = () => {
      if (document.visibilityState === 'visible') setRecord(readUnfinished(kind));
    };
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [kind]);

  const discard = useCallback(() => {
    discardUnfinished(kind);
    setRecord(null);
  }, [kind]);

  return [record, discard];
}
