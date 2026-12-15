/**
 * Test-Mikrofon (nur mit Debug-Schalter und `ohrwerk.fakeMic`): Ein Sägezahn mit Obertönen
 * „singt“ die Töne, die der Browser-Test über `window.__ohrwerkFakeMic.sing(midi)` vorgibt.
 * Erkennung, Glättung, Zerlegung und Auswertung laufen dabei unverändert.
 */

import { midiToHz } from './analysis';
import { FRAME_SIZE } from './detector';
import type { MicSession } from './mic';

export interface FakeMicControl {
  /** Diesen Ton ab sofort singen (MIDI mit Nachkommastellen); null = Stille. */
  sing(midi: number | null): void;
}

declare global {
  interface Window {
    __ohrwerkFakeMic?: FakeMicControl;
  }
}

export function openFakeMic(ctx: AudioContext, a4 = 440): MicSession {
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FRAME_SIZE;
  analyser.smoothingTimeConstant = 0;
  const destination = ctx.createMediaStreamDestination();
  osc.connect(gain);
  gain.connect(analyser);
  gain.connect(destination);
  osc.start();
  window.__ohrwerkFakeMic = {
    sing(midi) {
      const now = ctx.currentTime;
      if (midi === null) {
        gain.gain.setTargetAtTime(0, now, 0.005);
        return;
      }
      osc.frequency.setValueAtTime(midiToHz(midi, a4), now);
      gain.gain.setTargetAtTime(0.25, now, 0.005);
    },
  };
  let open = true;
  return {
    ctx,
    stream: destination.stream,
    analyser,
    delay: FRAME_SIZE / 2 / ctx.sampleRate,
    close() {
      if (!open) return;
      open = false;
      osc.stop();
      osc.disconnect();
      gain.disconnect();
      delete window.__ohrwerkFakeMic;
    },
  };
}
