import { create } from 'zustand';
import {
  isMicSupported,
  MicAccessError,
  openMic,
  type MicError,
  type MicSession,
} from '@/audio/pitch/mic';
import { openFakeMic } from '@/audio/pitch/fake-mic';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import { isDebug } from '@/ui/session/keys';

/** Browser-Tests: Test-Mikrofon statt echtem (Debug-Schalter und `ohrwerk.fakeMic`). */
function fakeMicEnabled(): boolean {
  try {
    return isDebug() && localStorage.getItem('ohrwerk.fakeMic') === '1';
  } catch {
    return false;
  }
}

export type MicStatus = 'idle' | 'asking' | 'ready' | 'error';

interface MicState {
  status: MicStatus;
  error: MicError | null;
  session: MicSession | null;
}

const supported = () => isMicSupported() || fakeMicEnabled();

export const useMicStore = create<MicState>()(() => ({
  status: supported() ? 'idle' : 'error',
  error: supported() ? null : 'unsupported',
  session: null,
}));

let users = 0;
let closeTimer: number | null = null;
let pending: Promise<MicSession | null> | null = null;

/** Nach dem letzten Nutzer noch so lange offen lassen (nächste Frage, ms). */
const CLOSE_DELAY = 2000;

/**
 * Mikrofon anfordern (einmal pro Lektion fragt der Browser nach der Erlaubnis). Läuft am
 * Kontext der Audio-Engine; ohne entsperrten Ton gibt es kein Mikrofon.
 */
export function requestMic(): Promise<MicSession | null> {
  const state = useMicStore.getState();
  if (state.session) return Promise.resolve(state.session);
  if (pending) return pending;
  const engine = getEngine();
  const ctx = engine?.ctx;
  if (!ctx || !(ctx instanceof AudioContext)) {
    useMicStore.setState({ status: 'error', error: 'failed' });
    return Promise.resolve(null);
  }
  useMicStore.setState({ status: 'asking', error: null });
  const opening = fakeMicEnabled()
    ? Promise.resolve(openFakeMic(ctx, useSettings.getState().a4))
    : openMic(ctx);
  pending = opening
    .then((session) => {
      useMicStore.setState({ status: 'ready', session, error: null });
      // Niemand braucht es mehr (z. B. Seite schon verlassen): gleich wieder schließen.
      if (users === 0) scheduleClose();
      return session;
    })
    .catch((error: unknown) => {
      const kind = error instanceof MicAccessError ? error.kind : 'failed';
      useMicStore.setState({ status: 'error', error: kind, session: null });
      return null;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

function scheduleClose() {
  if (closeTimer !== null) window.clearTimeout(closeTimer);
  closeTimer = window.setTimeout(() => {
    closeTimer = null;
    if (users > 0) return;
    closeMic();
  }, CLOSE_DELAY);
}

/** Mikrofon sofort schließen (Audio-Session zurück auf Wiedergabe). */
export function closeMic(): void {
  const { session } = useMicStore.getState();
  session?.close();
  useMicStore.setState({
    session: null,
    status: supported() ? 'idle' : 'error',
    error: supported() ? null : 'unsupported',
  });
}

/** Eine Komponente nutzt das Mikrofon; die Rückgabe gibt es wieder frei. */
export function holdMic(): () => void {
  users++;
  if (closeTimer !== null) {
    window.clearTimeout(closeTimer);
    closeTimer = null;
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users = Math.max(0, users - 1);
    if (users === 0) scheduleClose();
  };
}
