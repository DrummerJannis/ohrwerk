import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activityHeld,
  holdActivity,
  markVoice,
  onActivity,
  VOICE_GRACE_MS,
  voiceHeard,
} from '@/audio/activity';
import { createKeepAwake, IDLE_MS, POLL_MS, type KeepAwakeDeps } from './keep-awake';

/** Screen Wake Lock zum Mitzählen: wie oft angefragt, wie viele gerade gehalten. */
function fakeWakeLock() {
  const state = { requests: 0, held: 0, refuse: false };
  const sentinels: WakeLockSentinel[] = [];
  const wakeLock: Pick<WakeLock, 'request'> = {
    request: () => {
      state.requests += 1;
      if (state.refuse) return Promise.reject(new DOMException('Nein', 'NotAllowedError'));
      state.held += 1;
      const target = new EventTarget();
      let released = false;
      const sentinel = Object.assign(target, {
        type: 'screen' as const,
        onrelease: null,
        get released() {
          return released;
        },
        release: () => {
          if (!released) {
            released = true;
            state.held -= 1;
            target.dispatchEvent(new Event('release'));
          }
          return Promise.resolve();
        },
      }) as unknown as WakeLockSentinel;
      sentinels.push(sentinel);
      return Promise.resolve(sentinel);
    },
  };
  return { wakeLock, state, sentinels };
}

/** Lässt die Zeit laufen und wartet die Antworten des Wake Locks ab. */
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

describe('Bildschirm an, solange geübt wird (D-184)', () => {
  let fake: ReturnType<typeof fakeWakeLock>;
  let busy: boolean;
  let visible: boolean;
  const keepAwake = (deps: Partial<KeepAwakeDeps> = {}) =>
    createKeepAwake({
      wakeLock: fake.wakeLock,
      busy: () => busy,
      visible: () => visible,
      ...deps,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    fake = fakeWakeLock();
    busy = false;
    visible = true;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('außerhalb von Übungen und in Stille bleibt alles beim iPhone', async () => {
    const keeper = keepAwake();
    keeper.setFocus(false);
    keeper.touch();
    await wait(IDLE_MS);
    expect(fake.state.requests).toBe(0);
    expect(keeper.holding).toBe(false);
  });

  it('in einer Übung bis drei Minuten nach der letzten Berührung', async () => {
    const keeper = keepAwake();
    keeper.setFocus(true);
    await wait();
    expect(keeper.holding).toBe(true);
    await wait(IDLE_MS - 1000);
    expect(fake.state.held).toBe(1);
    // Eine Berührung kurz vor Schluss: Die drei Minuten beginnen neu.
    keeper.touch();
    await wait(2000);
    expect(fake.state.held).toBe(1);
    await wait(IDLE_MS - 2000);
    expect(fake.state.held).toBe(0);
    expect(keeper.holding).toBe(false);
    // Wieder berührt: wieder an, mit einer neuen Anfrage.
    keeper.touch();
    await wait();
    expect(fake.state).toMatchObject({ requests: 2, held: 1 });
  });

  it('Übung verlassen: sofort wieder beim iPhone', async () => {
    const keeper = keepAwake();
    keeper.setFocus(true);
    await wait();
    expect(fake.state.held).toBe(1);
    keeper.setFocus(false);
    await wait();
    expect(fake.state.held).toBe(0);
  });

  it('solange etwas klingt, auf jeder Seite, und danach nur in Übungen weiter', async () => {
    const keeper = keepAwake();
    keeper.setFocus(false);
    busy = true;
    keeper.touch();
    await wait();
    expect(fake.state.held).toBe(1);
    await wait(10 * 60_000);
    expect(fake.state.held).toBe(1);
    busy = false;
    await wait(POLL_MS);
    expect(fake.state.held).toBe(0);

    // In einer Übung zählen die drei Minuten ab dem Ende des Klangs.
    keeper.setFocus(true);
    busy = true;
    keeper.touch();
    await wait(5 * 60_000);
    busy = false;
    await wait(IDLE_MS - 1000);
    expect(fake.state.held).toBe(1);
    await wait(POLL_MS + 1000);
    expect(fake.state.held).toBe(0);
  });

  it('im Hintergrund los, zurück in der App wieder an', async () => {
    const keeper = keepAwake();
    keeper.setFocus(true);
    await wait();
    visible = false;
    // Das System gibt den Wake Lock beim Wechsel in den Hintergrund selbst frei.
    await fake.sentinels[0]?.release();
    keeper.update();
    await wait();
    expect(keeper.holding).toBe(false);
    visible = true;
    keeper.update();
    await wait();
    expect(fake.state).toMatchObject({ requests: 2, held: 1 });
  });

  it('abgelehnt (Stromsparmodus): die nächste Berührung fragt noch einmal', async () => {
    fake.state.refuse = true;
    const keeper = keepAwake();
    keeper.setFocus(true);
    await wait();
    expect(fake.state).toMatchObject({ requests: 1, held: 0 });
    fake.state.refuse = false;
    keeper.touch();
    await wait();
    expect(fake.state).toMatchObject({ requests: 2, held: 1 });
  });

  it('eine Antwort, die zu spät kommt, wird gleich wieder freigegeben', async () => {
    const keeper = keepAwake();
    keeper.setFocus(true);
    // Noch bevor der Wake Lock da ist, ist die Übung vorbei.
    keeper.setFocus(false);
    await wait();
    expect(fake.state).toMatchObject({ requests: 1, held: 0 });
    expect(keeper.holding).toBe(false);
  });

  it('ohne Screen Wake Lock passiert nichts, und nach dem Abbauen auch nicht', async () => {
    const without = keepAwake({ wakeLock: null });
    without.setFocus(true);
    await wait();
    expect(without.holding).toBe(false);

    const keeper = keepAwake();
    keeper.setFocus(true);
    await wait();
    keeper.dispose();
    await wait();
    expect(fake.state.held).toBe(0);
    keeper.touch();
    await wait(IDLE_MS);
    expect(fake.state.requests).toBe(1);
  });
});

describe('Was gerade läuft (D-184)', () => {
  it('zählt, was festgehalten wird, und meldet jeden Wechsel', () => {
    let calls = 0;
    const stop = onActivity(() => {
      calls += 1;
    });
    expect(activityHeld()).toBe(false);
    const releaseMic = holdActivity();
    const releasePlayer = holdActivity();
    expect(activityHeld()).toBe(true);
    releaseMic();
    releaseMic();
    expect(activityHeld()).toBe(true);
    releasePlayer();
    expect(activityHeld()).toBe(false);
    expect(calls).toBe(4);
    stop();
    holdActivity()();
    expect(calls).toBe(4);
  });
});

describe('Gesang zählt, ein offenes Mikrofon allein nicht (D-184)', () => {
  it('ein gehörter Ton gilt noch 20 Sekunden und meldet sich höchstens einmal pro Sekunde', () => {
    let calls = 0;
    const stop = onActivity(() => {
      calls += 1;
    });
    const t0 = 1_000_000;
    expect(voiceHeard(t0)).toBe(false);
    markVoice(t0);
    markVoice(t0 + 16);
    markVoice(t0 + 500);
    expect(calls).toBe(1);
    markVoice(t0 + 1000);
    expect(calls).toBe(2);
    expect(voiceHeard(t0 + 1000 + VOICE_GRACE_MS - 1)).toBe(true);
    expect(voiceHeard(t0 + 1000 + VOICE_GRACE_MS)).toBe(false);
    stop();
  });
});
