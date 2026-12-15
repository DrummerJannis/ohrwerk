import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMidiSupported, MidiAccessError, openMidi } from './access';

/** Minimaler Nachbau von Web MIDI: Eingänge mit `midimessage`, Zugriff mit `statechange`. */
class FakeInput extends EventTarget {
  readonly id: string;
  readonly name: string;
  state: 'connected' | 'disconnected' = 'connected';
  constructor(id: string, name: string) {
    super();
    this.id = id;
    this.name = name;
  }
  send(bytes: number[], timeStamp = 0) {
    const event = new Event('midimessage') as Event & { data: Uint8Array };
    Object.defineProperty(event, 'data', { value: new Uint8Array(bytes) });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    this.dispatchEvent(event);
  }
}

class FakeAccess extends EventTarget {
  readonly inputs = new Map<string, FakeInput>();
  plug(input: FakeInput) {
    this.inputs.set(input.id, input);
    this.dispatchEvent(new Event('statechange'));
  }
}

function install(request: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'requestMIDIAccess', {
    value: vi.fn(request),
    configurable: true,
  });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'requestMIDIAccess');
});

describe('Web MIDI', () => {
  it('erkennt, ob der Browser Web MIDI kann', () => {
    expect(isMidiSupported()).toBe(false);
    install(() => Promise.resolve(new FakeAccess()));
    expect(isMidiSupported()).toBe(true);
  });

  it('listet Geräte, liefert Töne mit Geräte-ID und hängt neue Geräte an', async () => {
    const access = new FakeAccess();
    const piano = new FakeInput('a', 'Digitalpiano');
    access.inputs.set('a', piano);
    install(() => Promise.resolve(access));
    const conn = await openMidi();
    expect(conn.devices()).toEqual([{ id: 'a', name: 'Digitalpiano' }]);

    const heard: string[] = [];
    const stop = conn.listen((event, device) => heard.push(`${device}:${event.type}${event.note}`));
    let changes = 0;
    conn.onDevicesChange(() => (changes += 1));

    piano.send([0x90, 60, 100], 12);
    piano.send([0xb0, 64, 127]); // Pedal: kein Ton
    piano.send([0x90, 60, 0]); // Note-on mit Stärke 0 = loslassen

    const pads = new FakeInput('b', 'Pads');
    access.plug(pads);
    expect(changes).toBe(1);
    expect(conn.devices().map((d) => d.id)).toEqual(['a', 'b']);
    pads.send([0x99, 38, 90]);
    access.plug(pads); // nochmal gemeldet: kein doppelter Empfang
    pads.send([0x89, 38, 0]);

    piano.state = 'disconnected';
    expect(conn.devices().map((d) => d.id)).toEqual(['b']);

    stop();
    piano.send([0x90, 62, 100]);
    expect(heard).toEqual(['a:on60', 'a:off60', 'b:on38', 'b:off38']);
  });

  it('unterscheidet verweigerte Erlaubnis und andere Fehler', async () => {
    install(() => Promise.reject(new DOMException('nein', 'SecurityError')));
    await expect(openMidi()).rejects.toMatchObject({ kind: 'denied' });
    install(() => Promise.reject(new DOMException('kaputt', 'InvalidStateError')));
    const error: unknown = await openMidi().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MidiAccessError);
    expect((error as MidiAccessError).kind).toBe('failed');
  });
});
