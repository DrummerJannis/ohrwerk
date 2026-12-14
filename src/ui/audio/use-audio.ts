import { useAudio, getEngine } from '@/state/audio-store';
import type { AudioEngine } from '@/audio/engine';

/** Die Engine, sobald Audio läuft – sonst null. Rendert bei Statuswechsel neu. */
export function useEngine(): AudioEngine | null {
  const status = useAudio((s) => s.status);
  return status === 'running' || status === 'interrupted' ? getEngine() : null;
}

/**
 * Für Klick-Handler: entsperrt Audio bei Bedarf (synchron, innerhalb der Geste)
 * und gibt die Engine zurück.
 */
export function ensureEngine(): AudioEngine | null {
  const state = useAudio.getState();
  if (state.status === 'locked' || state.status === 'interrupted') state.unlock();
  return getEngine();
}
