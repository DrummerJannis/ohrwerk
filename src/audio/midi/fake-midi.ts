/**
 * Test-Keyboard (nur mit Debug-Schalter und `ohrwerk.fakeMidi`): Der Browser-Test spielt über
 * `window.__ohrwerkFakeMidi` Töne, als kämen sie von einem echten MIDI-Keyboard.
 */

import type { MidiConnection, MidiDevice } from './access';
import type { MidiNoteEvent } from './messages';

export interface FakeMidiControl {
  /**
   * Taste anschlagen (Stärke 1–127). `at` ist der Zeitstempel (`performance.now()`-Zeit), wie
   * ihn ein echtes Gerät mitschickt; ohne Angabe gilt „jetzt“.
   */
  play(note: number, velocity?: number, at?: number): void;
  /** Taste loslassen. */
  release(note: number): void;
  /** Mehrere Tasten fast gleichzeitig anschlagen (je 10 ms Abstand) und loslassen. */
  chord(notes: readonly number[]): void;
}

declare global {
  interface Window {
    __ohrwerkFakeMidi?: FakeMidiControl;
  }
}

const DEVICE: MidiDevice = { id: 'fake', name: 'Test-Keyboard' };

export function openFakeMidi(): MidiConnection {
  const listeners = new Set<(event: MidiNoteEvent, deviceId: string) => void>();
  const emit = (event: Omit<MidiNoteEvent, 'time' | 'channel'>, at?: number) => {
    const full: MidiNoteEvent = { ...event, channel: 1, time: at ?? performance.now() };
    for (const fn of listeners) fn(full, DEVICE.id);
  };
  window.__ohrwerkFakeMidi = {
    play: (note, velocity = 90, at) => emit({ type: 'on', note, velocity }, at),
    release: (note) => emit({ type: 'off', note, velocity: 0 }),
    chord(notes) {
      notes.forEach((note, i) => {
        window.setTimeout(() => emit({ type: 'on', note, velocity: 80 }), i * 10);
        window.setTimeout(() => emit({ type: 'off', note, velocity: 0 }), 400);
      });
    },
  };
  return {
    devices: () => [DEVICE],
    listen(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    onDevicesChange: () => () => undefined,
  };
}
