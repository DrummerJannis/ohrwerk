import { parseMidiMessage, type MidiNoteEvent } from './messages';

/** Ein MIDI-Eingang (Keyboard, Pad, E-Drums). */
export interface MidiDevice {
  id: string;
  name: string;
}

/** Offene MIDI-Verbindung: Geräte auflisten und Töne empfangen. */
export interface MidiConnection {
  devices(): MidiDevice[];
  /** Töne aller Eingänge empfangen (mit Geräte-ID). Rückgabe: abmelden. */
  listen(onEvent: (event: MidiNoteEvent, deviceId: string) => void): () => void;
  /** Gerät angesteckt oder abgezogen. Rückgabe: abmelden. */
  onDevicesChange(fn: () => void): () => void;
}

/** Web MIDI gibt es in Chrome und Edge am Computer, nicht in Safari und nicht auf dem iPhone. */
export function isMidiSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
}

export type MidiOpenError = 'denied' | 'failed';

export class MidiAccessError extends Error {
  readonly kind: MidiOpenError;
  constructor(kind: MidiOpenError) {
    super(`MIDI: ${kind}`);
    this.kind = kind;
  }
}

/** Zugriff anfragen (ohne SysEx). Der Browser fragt beim ersten Mal nach der Erlaubnis. */
export async function openMidi(): Promise<MidiConnection> {
  try {
    const access = await navigator.requestMIDIAccess({ sysex: false });
    return wrapAccess(access);
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    throw new MidiAccessError(
      name === 'SecurityError' || name === 'NotAllowedError' ? 'denied' : 'failed',
    );
  }
}

function wrapAccess(access: MIDIAccess): MidiConnection {
  const listeners = new Set<(event: MidiNoteEvent, deviceId: string) => void>();
  const changeListeners = new Set<() => void>();
  const attached = new Set<string>();

  const attach = () => {
    access.inputs.forEach((input) => {
      if (attached.has(input.id)) return;
      attached.add(input.id);
      input.addEventListener('midimessage', (message) => {
        const { data } = message;
        if (!data) return;
        const event = parseMidiMessage(data, message.timeStamp);
        if (!event) return;
        for (const fn of listeners) fn(event, input.id);
      });
    });
  };
  attach();
  access.addEventListener('statechange', () => {
    attach();
    for (const fn of changeListeners) fn();
  });

  return {
    devices: () => {
      const list: MidiDevice[] = [];
      access.inputs.forEach((input) => {
        if (input.state === 'connected') list.push({ id: input.id, name: input.name ?? input.id });
      });
      return list;
    },
    listen(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    onDevicesChange(fn) {
      changeListeners.add(fn);
      return () => changeListeners.delete(fn);
    },
  };
}
