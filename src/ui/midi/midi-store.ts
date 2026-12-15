import { create } from 'zustand';
import {
  isMidiSupported,
  MidiAccessError,
  openMidi,
  type MidiConnection,
  type MidiDevice,
} from '@/audio/midi/access';
import { openFakeMidi } from '@/audio/midi/fake-midi';
import type { MidiNoteEvent } from '@/audio/midi/messages';
import { useSettings } from '@/state/settings-store';
import { isDebug } from '@/ui/session/keys';

/** Browser-Tests: Test-Keyboard statt Web MIDI (Debug-Schalter und `ohrwerk.fakeMidi`). */
function fakeMidiEnabled(): boolean {
  try {
    return isDebug() && localStorage.getItem('ohrwerk.fakeMidi') === '1';
  } catch {
    return false;
  }
}

export type MidiStatus = 'unsupported' | 'off' | 'asking' | 'ready' | 'denied' | 'error';

interface MidiState {
  status: MidiStatus;
  devices: MidiDevice[];
  /** Zuletzt angeschlagener Ton (Anzeige in den Einstellungen). */
  lastNote: number | null;
}

export const midiAvailable = (): boolean => isMidiSupported() || fakeMidiEnabled();

export const useMidiStore = create<MidiState>()(() => ({
  status: midiAvailable() ? 'off' : 'unsupported',
  devices: [],
  lastNote: null,
}));

type NoteListener = (event: MidiNoteEvent) => void;
const listeners = new Set<NoteListener>();
let connection: MidiConnection | null = null;
let pending: Promise<boolean> | null = null;

/** Töne vom Keyboard empfangen (nur vom gewählten Gerät). Rückgabe: abmelden. */
export function onMidiNote(fn: NoteListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function accepts(deviceId: string): boolean {
  const selected = useSettings.getState().midiDevice;
  if (selected === null) return true;
  // Gewähltes Gerät nicht angesteckt: lieber alle hören als gar keins.
  if (!useMidiStore.getState().devices.some((d) => d.id === selected)) return true;
  return deviceId === selected;
}

/**
 * Mit Web MIDI verbinden. Der Browser fragt beim ersten Mal nach der Erlaubnis; danach merkt
 * sich Ohrwerk das und verbindet beim Start von selbst.
 */
export function connectMidi(): Promise<boolean> {
  if (connection) return Promise.resolve(true);
  if (pending) return pending;
  if (!midiAvailable()) return Promise.resolve(false);
  useMidiStore.setState({ status: 'asking' });
  const opening = fakeMidiEnabled() ? Promise.resolve(openFakeMidi()) : openMidi();
  pending = opening
    .then((conn) => {
      connection = conn;
      const refresh = () => useMidiStore.setState({ devices: conn.devices() });
      conn.onDevicesChange(refresh);
      conn.listen((event, deviceId) => {
        if (!accepts(deviceId)) return;
        if (event.type === 'on') useMidiStore.setState({ lastNote: event.note });
        for (const fn of listeners) fn(event);
      });
      useMidiStore.setState({ status: 'ready', devices: conn.devices() });
      useSettings.getState().setMidiEnabled(true);
      return true;
    })
    .catch((error: unknown) => {
      const denied = error instanceof MidiAccessError && error.kind === 'denied';
      useMidiStore.setState({ status: denied ? 'denied' : 'error' });
      if (denied) useSettings.getState().setMidiEnabled(false);
      return false;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}
