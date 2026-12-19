import type { CueVoice } from '@/audio/types';
import { getEngine } from '@/state/audio-store';

/**
 * Spielt einen Rückmelde-Klang, sofern Audio schon läuft. Die Lautstärke regelt der Bus
 * „Rückmeldungen“ in den Einstellungen; ganz links sind die Klänge aus.
 */
export function playCue(voice: CueVoice): void {
  const engine = getEngine();
  if (!engine) return;
  try {
    engine.play({ duration: 0.3, events: [{ at: 0, dur: 0.05, pitch: 60, vel: 1, voice }] });
  } catch {
    // Der Klang ist Beiwerk: Ein Fehler darf die Lektion nicht stören.
  }
}
