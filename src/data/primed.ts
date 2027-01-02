import { Dexie } from 'dexie';

/**
 * Vorgeladene Abfragen (D-189): Eine Seite steht beim Öffnen gleich fertig da, wie in einer App
 * von Apple, statt erst leer zu erscheinen und sich dann Stück für Stück zu füllen (am Handy gut
 * zu sehen; beim Hereinschieben kamen Daten sogar erst nach dem Übergang an). Dazu lädt der
 * Router vor dem Seitenwechsel die Abfragen der neuen Seite, höchstens kurz (`prime`); die Seite
 * nimmt deren Ergebnis als ersten Stand (`usePrimedQuery`) und bleibt danach wie bisher live.
 *
 * Gemerkt wird nur im Speicher, je Abfrage und Parametern (Schlüssel). Jede Änderung in der
 * Datenbank (auch aus einem anderen Fenster) verwirft alles Gemerkte, und eine Abfrage, die schon
 * vor der Änderung lief, legt ihr Ergebnis nicht mehr ab. Nach einer Minute gilt ein Ergebnis als
 * alt, weil manches von der Uhrzeit abhängt (etwa wie viele Karten fällig sind).
 *
 * Ein Antippen soll sofort etwas bewirken. Deshalb wartet ein Wechsel nur kurz, und eine Abfrage,
 * die dabei nicht rechtzeitig fertig wurde, gilt als langsam: Auf sie wartet kein Wechsel mehr.
 * Wird sie wieder deutlich schneller, wartet der Wechsel wieder auf sie. Das gilt je Art der
 * Abfrage (der Teil des Schlüssels vor dem `:`) und bleibt über das Schließen der App hinaus
 * gemerkt, sonst wartete jedes Öffnen einmal vergeblich.
 *
 * Schwer sind die Abfragen über die Antworten der letzten 120 Tage (bei fleißigem Üben viele
 * Tausend): Sie starten erst, wenn die leichten fertig sind, damit sie die nicht aufhalten, und
 * ihre Seiten lesen sie nicht selbst noch einmal, sondern nehmen das Ergebnis des Routers mit
 * (`usePrimedValue`). Auch eine langsame schwere Abfrage startet deshalb schon beim Antippen,
 * nur wartet der Wechsel nicht auf sie. Leichte Live-Abfragen, die als langsam gelten, lädt wie
 * früher erst die Seite, denn die liest sie ohnehin selbst.
 */
export interface PrimedQuery<T> {
  /** Eindeutig je Abfrage samt Parametern, etwa `training:{"minutes":10,…}`. */
  readonly key: string;
  readonly run: () => Promise<T>;
  /** Liest viele Antworten; die Seite nimmt sie mit `usePrimedValue`, nicht live. */
  readonly heavy?: boolean;
}

export function primedQuery<T>(
  key: string,
  run: () => Promise<T>,
  options: { heavy?: boolean } = {},
): PrimedQuery<T> {
  return options.heavy ? { key, run, heavy: true } : { key, run };
}

/** So lange wartet ein Seitenwechsel höchstens auf die Daten der neuen Seite. */
export const PRIME_WAIT_MS = 150;
/** Eine langsame Abfrage, die wieder so schnell ist, wird wieder abgewartet. */
export const PRIME_FAST_MS = PRIME_WAIT_MS / 2;
/** Danach gilt ein gemerktes Ergebnis als alt. */
export const PRIMED_MAX_AGE_MS = 60_000;

interface Entry {
  value: unknown;
  at: number;
}

const entries = new Map<string, Entry>();
/** Laufende Abfragen je Schlüssel, damit dieselbe nicht doppelt läuft. */
const running = new Map<string, { generation: number; promise: Promise<unknown> }>();
/** Zählt die Änderungen in der Datenbank. */
let generation = 0;
/** Hier merkt sich die App, welche Arten von Abfragen langsam sind (nur Namen, keine Daten). */
export const SLOW_QUERIES_KEY = 'ohrwerk.slowQueries';

function readSlow(): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SLOW_QUERIES_KEY) ?? '[]');
    return new Set(
      Array.isArray(raw) ? raw.filter((kind): kind is string => typeof kind === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function saveSlow(): void {
  try {
    if (slow.size === 0) localStorage.removeItem(SLOW_QUERIES_KEY);
    else localStorage.setItem(SLOW_QUERIES_KEY, JSON.stringify([...slow].sort()));
  } catch {
    // Ohne Speicher gilt es nur, solange die App offen ist.
  }
}

/** Arten von Abfragen, auf die kein Wechsel mehr wartet. */
const slow = readSlow();

function markSlow(key: string): void {
  const kind = kindOf(key);
  if (slow.has(kind)) return;
  slow.add(kind);
  saveSlow();
}

function markFast(key: string): void {
  if (slow.delete(kindOf(key))) saveSlow();
}
/** Wer bei jeder Änderung in der Datenbank neu laden will (`usePrimedValue`). */
const listeners = new Set<() => void>();

function kindOf(key: string): string {
  const colon = key.indexOf(':');
  return colon === -1 ? key : key.slice(0, colon);
}

/*
 * Dexie meldet jede Änderung erst nach dem Speichern, an alle Zuhörer nacheinander und die zuletzt
 * angemeldeten zuerst. Eine Live-Abfrage, die wegen derselben Änderung neu startet, zählt deshalb
 * noch zur alten Runde und legt ihr (frisches) Ergebnis nicht ab: Das kostet höchstens ein Vorladen
 * mehr, nie einen veralteten Stand. Eine gerade neu angelegte Datenbank (allererster Start) meldet
 * beim Öffnen alles als geändert: Dieses eine Mal lädt die Seite selbst.
 */
Dexie.on('storagemutated', () => {
  generation += 1;
  entries.clear();
  for (const listener of [...listeners]) listener();
});

/** Meldet jede Änderung in der Datenbank, nachdem das Gemerkte verworfen ist. */
export function onPrimedChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function fresh(entry: Entry | undefined, now: number): entry is Entry {
  return entry !== undefined && now - entry.at <= PRIMED_MAX_AGE_MS;
}

/** Gemerktes, noch frisches Ergebnis; undefined, wenn es keins gibt. */
export function peekPrimed<T>(query: PrimedQuery<T>): T | undefined {
  const entry = entries.get(query.key);
  return fresh(entry, Date.now()) ? (entry.value as T) : undefined;
}

/**
 * Führt die Abfrage aus und merkt sich das Ergebnis, sofern sich die Datenbank inzwischen nicht
 * geändert hat. Auch die Live-Abfrage der Seite läuft hierüber, damit das Gemerkte aktuell bleibt.
 */
export function runPrimed<T>(query: PrimedQuery<T>): Promise<T> {
  const started = generation;
  const begin = performance.now();
  const promise = query.run().then((value) => {
    if (started === generation) entries.set(query.key, { value, at: Date.now() });
    if (performance.now() - begin <= PRIME_FAST_MS) markFast(query.key);
    return value;
  });
  const run = { generation: started, promise };
  running.set(query.key, run);
  const done = () => {
    if (running.get(query.key) === run) running.delete(query.key);
  };
  promise.then(done, done);
  return promise;
}

/**
 * Für einmaliges Laden (nicht für Live-Abfragen, die selbst lesen müssen, um Änderungen zu
 * bemerken): das frisch Gemerkte, sonst die schon laufende Abfrage, sonst eine neue.
 */
export function loadPrimed<T>(query: PrimedQuery<T>): Promise<T> {
  const entry = entries.get(query.key);
  if (fresh(entry, Date.now())) return Promise.resolve(entry.value as T);
  const run = running.get(query.key);
  if (run?.generation === generation) return run.promise as Promise<T>;
  return runPrimed(query);
}

/** Ob ein Wechsel auf diese Abfrage noch wartet (sonst lädt sie erst mit der Seite). */
export function isSlowPrimed(query: PrimedQuery<unknown>): boolean {
  return slow.has(kindOf(query.key));
}

/**
 * Lädt die Abfragen, die noch nicht frisch gemerkt sind (eine schon laufende wird abgewartet, nicht
 * neu gestartet), und wartet darauf höchstens `wait` Millisekunden: erst die leichten, dann die
 * schweren. Was bis dahin nicht fertig ist, gilt ab jetzt als langsam; auf Langsames wartet es
 * nicht mehr (schwere startet es trotzdem, leichte nicht). Fehler bleiben still: Die Seite lädt
 * dann wie bisher selbst.
 */
export async function prime(
  queries: readonly PrimedQuery<unknown>[],
  wait: number = PRIME_WAIT_MS,
): Promise<void> {
  const now = Date.now();
  const due = queries.filter((query) => !fresh(entries.get(query.key), now));
  const light = due.filter((query) => !query.heavy && !isSlowPrimed(query));
  const heavy = due.filter((query) => query.heavy === true);
  if (light.length === 0 && heavy.length === 0) return;
  const open = new Set<PrimedQuery<unknown>>();
  const start = (list: readonly PrimedQuery<unknown>[]) =>
    Promise.all(
      list.map((query) => {
        open.add(query);
        const settled = () => {
          open.delete(query);
        };
        return loadPrimed(query).then(settled, settled);
      }),
    );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, wait);
  });
  await Promise.race([start(light), timeout]);
  const late = heavy.filter((query) => isSlowPrimed(query));
  const awaited = heavy.filter((query) => !isSlowPrimed(query));
  void start(late);
  await Promise.race([start(awaited), timeout]);
  clearTimeout(timer);
  for (const query of open) markSlow(query.key);
}

/** Nur für Tests: alles Gemerkte vergessen. */
export function forgetPrimed(): void {
  generation += 1;
  entries.clear();
  running.clear();
  slow.clear();
  saveSlow();
}
