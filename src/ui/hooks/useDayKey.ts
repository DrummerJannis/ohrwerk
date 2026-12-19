import { useSyncExternalStore } from 'react';
import { dayKey } from '@/learning/streak';

/** Millisekunden bis kurz nach der nächsten Mitternacht (Ortszeit, auch bei Zeitumstellung). */
export function msUntilNextDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

function subscribe(onChange: () => void): () => void {
  let timer = 0;
  const arm = () => {
    timer = window.setTimeout(() => {
      onChange();
      arm();
    }, msUntilNextDay(new Date()));
  };
  arm();
  // Im Hintergrund laufen Zeitgeber oft nicht: beim Zurückkehren neu nachsehen.
  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('focus', onChange);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('focus', onChange);
  };
}

const snapshot = () => dayKey(new Date());

/**
 * Heutiger Tag als 'JJJJ-MM-TT'. Wechselt um Mitternacht und wenn die App wieder in den
 * Vordergrund kommt: Eine App auf dem Home-Bildschirm bleibt oft über Nacht geöffnet, und am
 * Morgen soll „heute“ auch wirklich heute sein.
 */
export function useDayKey(): string {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
