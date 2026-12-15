import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeInput extends EventTarget {
  readonly id: string;
  readonly name: string;
  readonly state = 'connected';
  constructor(id: string) {
    super();
    this.id = id;
    this.name = `Gerät ${id}`;
  }
  note(note: number) {
    const event = new Event('midimessage');
    Object.defineProperty(event, 'data', { value: new Uint8Array([0x90, note, 100]) });
    this.dispatchEvent(event);
  }
}

class FakeAccess extends EventTarget {
  readonly inputs = new Map([
    ['a', new FakeInput('a')],
    ['b', new FakeInput('b')],
  ]);
}

let request = vi.fn<() => Promise<unknown>>();

async function load(open: () => Promise<unknown>) {
  request = vi.fn(open);
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: request, configurable: true });
  vi.resetModules();
  const store = await import('./midi-store');
  const { useSettings } = await import('@/state/settings-store');
  return { ...store, useSettings };
}

beforeEach(() => localStorage.clear());
afterEach(() => Reflect.deleteProperty(navigator, 'requestMIDIAccess'));

describe('MIDI-Verbindung', () => {
  it('ohne Web MIDI: nicht verfügbar', async () => {
    vi.resetModules();
    const { useMidiStore, connectMidi } = await import('./midi-store');
    expect(useMidiStore.getState().status).toBe('unsupported');
    await expect(connectMidi()).resolves.toBe(false);
  });

  it('verbindet einmal, merkt es sich und hört nur auf das gewählte Gerät', async () => {
    const access = new FakeAccess();
    const { useMidiStore, connectMidi, onMidiNote, useSettings } = await load(() =>
      Promise.resolve(access),
    );
    expect(useMidiStore.getState().status).toBe('off');
    const [first, second] = [connectMidi(), connectMidi()];
    expect(useMidiStore.getState().status).toBe('asking');
    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(useMidiStore.getState()).toMatchObject({
      status: 'ready',
      devices: [{ id: 'a' }, { id: 'b' }],
    });
    expect(useSettings.getState().midiEnabled).toBe(true);

    const heard: number[] = [];
    const stop = onMidiNote((e) => heard.push(e.note));
    access.inputs.get('a')?.note(60);
    access.inputs.get('b')?.note(62);
    useSettings.getState().setMidiDevice('b');
    access.inputs.get('a')?.note(64);
    access.inputs.get('b')?.note(65);
    useSettings.getState().setMidiDevice('weg'); // nicht angesteckt: alle hören
    access.inputs.get('a')?.note(67);
    stop();
    access.inputs.get('a')?.note(69);
    expect(heard).toEqual([60, 62, 65, 67]);
    expect(useMidiStore.getState().lastNote).toBe(69);
  });

  it('verweigerte Erlaubnis: kein Verbinden beim nächsten Start', async () => {
    const { useMidiStore, connectMidi, useSettings } = await load(() =>
      Promise.reject(new DOMException('nein', 'NotAllowedError')),
    );
    useSettings.getState().setMidiEnabled(true);
    await expect(connectMidi()).resolves.toBe(false);
    expect(useMidiStore.getState().status).toBe('denied');
    expect(useSettings.getState().midiEnabled).toBe(false);
  });

  it('anderer Fehler: Hinweis, Einstellung bleibt', async () => {
    const { useMidiStore, connectMidi, useSettings } = await load(() =>
      Promise.reject(new Error('kaputt')),
    );
    useSettings.getState().setMidiEnabled(true);
    await expect(connectMidi()).resolves.toBe(false);
    expect(useMidiStore.getState().status).toBe('error');
    expect(useSettings.getState().midiEnabled).toBe(true);
  });
});
