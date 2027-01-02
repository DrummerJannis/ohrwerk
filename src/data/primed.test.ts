import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from './db';
import {
  forgetPrimed,
  isSlowPrimed,
  loadPrimed,
  onPrimedChange,
  peekPrimed,
  prime,
  PRIME_WAIT_MS,
  PRIMED_MAX_AGE_MS,
  primedQuery,
  runPrimed,
  SLOW_QUERIES_KEY,
} from './primed';

const day = { day: '2027-01-02', seconds: 60, questions: 3, correct: 2, lessons: 1 };

beforeEach(async () => {
  await db.daily.clear();
  forgetPrimed();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('vorgeladene Abfragen (D-189)', () => {
  it('merkt sich das Ergebnis des Vorladens für den ersten Stand der Seite', async () => {
    const days = primedQuery('test:days', () => db.daily.toArray());
    expect(peekPrimed(days)).toBeUndefined();
    await db.daily.put(day);
    forgetPrimed();
    await prime([days]);
    expect(peekPrimed(days)).toEqual([day]);
  });

  it('vergisst alles Gemerkte, sobald sich die Datenbank ändert', async () => {
    const days = primedQuery('test:days', () => db.daily.toArray());
    await prime([days]);
    expect(peekPrimed(days)).toEqual([]);
    await db.daily.put(day);
    expect(peekPrimed(days)).toBeUndefined();
  });

  it('legt nichts ab, wenn sich die Daten während der Abfrage geändert haben', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slow = primedQuery('test:slow', async () => {
      const rows = await db.daily.toArray();
      await gate;
      return rows;
    });
    const running = runPrimed(slow);
    await db.daily.put(day);
    release();
    // Die Abfrage selbst liefert ihr Ergebnis, nur gemerkt wird es nicht: Es könnte alt sein.
    await running;
    expect(peekPrimed(slow)).toBeUndefined();
  });

  it('fragt nur, was noch nicht frisch gemerkt ist', async () => {
    const run = vi.fn(() => db.daily.toArray());
    const days = primedQuery('test:days', run);
    await prime([days]);
    await prime([days]);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('wartet höchstens kurz und lässt die Abfrage weiterlaufen', async () => {
    vi.useFakeTimers();
    let finish: (value: string) => void = () => undefined;
    const slow = primedQuery(
      'test:never',
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    );
    let done = false;
    const waiting = prime([slow]).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(PRIME_WAIT_MS - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await waiting;
    expect(done).toBe(true);
    // Kommt das Ergebnis später doch noch, steht es für das nächste Mal bereit.
    finish('spät');
    await vi.advanceTimersByTimeAsync(0);
    expect(peekPrimed(slow)).toBe('spät');
  });

  it('bleibt bei Fehlern still', async () => {
    const broken = primedQuery<number>('test:broken', () => Promise.reject(new Error('kaputt')));
    await expect(prime([broken])).resolves.toBeUndefined();
    expect(peekPrimed(broken)).toBeUndefined();
  });

  it('hält ein Ergebnis eine Minute lang für frisch (manches hängt von der Uhrzeit ab)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 2, 20, 0, 0));
    const run = vi.fn(() => db.daily.toArray());
    const days = primedQuery('test:days', run);
    await prime([days]);
    vi.setSystemTime(Date.now() + PRIMED_MAX_AGE_MS);
    expect(peekPrimed(days)).toEqual([]);
    vi.setSystemTime(Date.now() + 1);
    expect(peekPrimed(days)).toBeUndefined();
    await prime([days]);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('lädt einmalig: Gemerktes, sonst die laufende Abfrage, sonst eine neue', async () => {
    const run = vi.fn(() => db.daily.toArray());
    const days = primedQuery('test:days', run);
    const [first, second] = await Promise.all([loadPrimed(days), loadPrimed(days)]);
    expect(first).toEqual([]);
    expect(second).toBe(first);
    expect(run).toHaveBeenCalledTimes(1);
    await loadPrimed(days);
    expect(run).toHaveBeenCalledTimes(1);
    await db.daily.put(day);
    expect(await loadPrimed(days)).toEqual([day]);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('startet beim Vorladen keine zweite, wenn dieselbe Abfrage schon läuft', async () => {
    const run = vi.fn(() => db.daily.toArray());
    const days = primedQuery('test:days', run);
    const live = runPrimed(days);
    await prime([days]);
    await live;
    expect(run).toHaveBeenCalledTimes(1);
    expect(peekPrimed(days)).toEqual([]);
  });

  it('wartet nicht auf eine Abfrage, die vor einer Änderung begann', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    const days = primedQuery('test:days', async () => {
      calls += 1;
      const rows = await db.daily.toArray();
      if (calls === 1) await gate;
      return rows;
    });
    const old = runPrimed(days);
    await db.daily.put(day);
    // Die alte Abfrage kann den neuen Tag verpasst haben: Es läuft eine neue.
    expect(await loadPrimed(days)).toEqual([day]);
    release();
    await old;
    expect(calls).toBe(2);
    expect(peekPrimed(days)).toEqual([day]);
  });

  it('wartet auf eine zu späte Art von Abfrage nicht mehr und startet sie nicht vorab', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    let finish: (value: string) => void = () => undefined;
    const late = primedQuery(
      'spaet:1',
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    );
    const waiting = prime([late]);
    await vi.advanceTimersByTimeAsync(PRIME_WAIT_MS);
    await waiting;
    expect(isSlowPrimed(late)).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    finish('da');
    await vi.advanceTimersByTimeAsync(0);
    // Das späte Ergebnis steht für das nächste Mal bereit, die Art bleibt aber langsam.
    expect(peekPrimed(late)).toBe('da');
    const run = vi.fn(() => Promise.resolve('schnell'));
    const sibling = primedQuery('spaet:2', run);
    expect(isSlowPrimed(sibling)).toBe(true);
    await prime([sibling]);
    expect(run).not.toHaveBeenCalled();
  });

  it('wartet wieder auf eine langsame Art, sobald sie wieder schnell fertig ist', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const late = primedQuery('tage:spaet', () => new Promise<never>(() => undefined));
    const waiting = prime([late]);
    await vi.advanceTimersByTimeAsync(PRIME_WAIT_MS);
    await waiting;
    vi.useRealTimers();
    const run = vi.fn(() => db.daily.toArray());
    const days = primedQuery('tage:alle', run);
    expect(isSlowPrimed(days)).toBe(true);
    // Die Seite lädt selbst, und diesmal ging es schnell.
    await runPrimed(primedQuery('tage:heute', () => Promise.resolve([])));
    expect(isSlowPrimed(days)).toBe(false);
    await prime([days]);
    expect(run).toHaveBeenCalledTimes(1);
    expect(peekPrimed(days)).toEqual([]);
  });

  it('startet schwere Abfragen erst, wenn die leichten fertig sind', async () => {
    const order: string[] = [];
    let finishLight: () => void = () => undefined;
    const light = primedQuery(
      'leicht',
      () =>
        new Promise<string>((resolve) => {
          order.push('leicht');
          finishLight = () => {
            order.push('leicht fertig');
            resolve('l');
          };
        }),
    );
    const heavy = primedQuery(
      'schwer',
      () => {
        order.push('schwer');
        return Promise.resolve('s');
      },
      { heavy: true },
    );
    const waiting = prime([heavy, light]);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(order).toEqual(['leicht']);
    finishLight();
    await waiting;
    expect(order).toEqual(['leicht', 'leicht fertig', 'schwer']);
    expect(peekPrimed(heavy)).toBe('s');
  });

  it('startet eine langsame schwere Abfrage gleich, wartet aber nicht mehr auf sie', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    let finish: (value: string) => void = () => undefined;
    const run = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    );
    const first = prime([primedQuery('verlauf:1', run, { heavy: true })]);
    await vi.advanceTimersByTimeAsync(PRIME_WAIT_MS);
    await first;
    finish('alt');
    await vi.advanceTimersByTimeAsync(0);
    const next = primedQuery('verlauf:2', run, { heavy: true });
    expect(isSlowPrimed(next)).toBe(true);
    let done = false;
    const second = prime([next]).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    // Sie läuft schon, die Seite nimmt sie gleich mit, aber der Wechsel wartet nicht auf sie.
    expect(run).toHaveBeenCalledTimes(2);
    expect(done).toBe(true);
    await second;
  });

  it('meldet Änderungen in der Datenbank, bis man sich abmeldet', async () => {
    const heard = vi.fn();
    const stop = onPrimedChange(heard);
    await db.daily.put(day);
    expect(heard).toHaveBeenCalled();
    const times = heard.mock.calls.length;
    stop();
    await db.daily.put({ ...day, seconds: 120 });
    expect(heard).toHaveBeenCalledTimes(times);
  });

  it('merkt sich langsame Arten über einen Neustart der App hinweg', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const waiting = prime([primedQuery('verlauf:1', () => new Promise<never>(() => undefined))]);
    await vi.advanceTimersByTimeAsync(PRIME_WAIT_MS);
    await waiting;
    expect(JSON.parse(localStorage.getItem(SLOW_QUERIES_KEY) ?? '[]')).toEqual(['verlauf']);
    vi.useRealTimers();
    vi.resetModules();
    const restarted = await import('./primed');
    const next = restarted.primedQuery('verlauf:2', () => Promise.resolve(1));
    expect(restarted.isSlowPrimed(next)).toBe(true);
    // Ist sie wieder schnell, wartet der Wechsel wieder auf sie, auch nach dem nächsten Start.
    await restarted.runPrimed(next);
    expect(restarted.isSlowPrimed(next)).toBe(false);
    expect(localStorage.getItem(SLOW_QUERIES_KEY)).toBeNull();
  });

  it('übersteht einen kaputten Eintrag im Speicher', async () => {
    localStorage.setItem(SLOW_QUERIES_KEY, '{kaputt');
    vi.resetModules();
    const restarted = await import('./primed');
    expect(
      restarted.isSlowPrimed(restarted.primedQuery('verlauf:1', () => Promise.resolve(1))),
    ).toBe(false);
    localStorage.setItem(SLOW_QUERIES_KEY, JSON.stringify(['tage', 3, null]));
    vi.resetModules();
    const again = await import('./primed');
    expect(again.isSlowPrimed(again.primedQuery('tage:1', () => Promise.resolve(1)))).toBe(true);
  });

  it('unterscheidet Abfragen nach ihrem Schlüssel', async () => {
    await db.daily.put(day);
    forgetPrimed();
    const all = primedQuery('test:all', () => db.daily.toArray());
    const count = primedQuery('test:count', () => db.daily.count());
    await prime([all, count]);
    expect(peekPrimed(all)).toEqual([day]);
    expect(peekPrimed(count)).toBe(1);
  });
});
