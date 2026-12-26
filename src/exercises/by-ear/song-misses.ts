/**
 * Daneben kommt wieder (D-148): Stellen aus den Werkzeugen ohne Klavier, die beim ersten Versuch
 * danebenlagen, kommen in den nächsten Runden wieder, bis sie einmal sitzen. Hier stehen nur die
 * Daten und Regeln, ohne Lieder und Klänge: So kann die Datenbank damit rechnen, ohne das
 * Liederbuch zu laden.
 */

/** Die Werkzeuge ohne Klavier, deren Stellen wiederkommen („Welches Lied?“ seit D-153). */
export type SongTool = 'wrongNote' | 'degrees' | 'tonic' | 'rhythm' | 'interval' | 'which';

export const SONG_TOOLS: readonly SongTool[] = [
  'wrongNote',
  'degrees',
  'tonic',
  'rhythm',
  'interval',
  'which',
];

/** Höchstens so viele Stellen kommen in einer Runde wieder; die übrigen warten auf die nächste. */
export const AGAIN_MAX = 2;

/** Höchstens so viele Stellen merkt sich jedes Werkzeug; die am längsten zurückliegenden fallen weg. */
export const MISS_MAX = 12;

/**
 * Eine Stelle: Lied, erster Abschnitt und bei „Stufen im Lied“ und „Intervall im Lied“ (D-150) der
 * gefragte Ton. Das macht sie aus. Die Tonart gehört nicht dazu: In jeder Tonart ist es dieselbe
 * Stelle.
 */
export interface SongLine {
  songId: string;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /**
   * Stufen im Lied: der gefragte Ton der Stelle (ab 0); Intervall im Lied: der zweite Ton des
   * gefragten Schritts. Bei den anderen Werkzeugen fehlt er.
   */
  note?: number;
  /**
   * Grundton der Tonart, in der die Stelle klang (beim Merken) oder danebenlag (beim
   * Wiederkommen): Sie kommt in einer anderen wieder. Fehlt bei Stellen von vor dieser Angabe.
   */
  key?: string;
}

/** Eine Stelle, die danebenlag, wie sie im Fortschritt ihres Liedes liegt. */
export interface SongMiss {
  tool: SongTool;
  section: number;
  note?: number;
  /** Grundton der Tonart, in der sie danebenlag. */
  key?: string;
  /** Zuletzt danebengelegen (ms seit 1970). */
  at: number;
}

/** Was von einem gespeicherten Lied zählt. */
export interface SongMissSource {
  songId: string;
  misses?: readonly SongMiss[] | undefined;
}

/** Dieselbe Stelle desselben Werkzeugs? Die Tonart zählt nicht: In jeder ist es dieselbe Stelle. */
export function sameLine(
  miss: SongMiss,
  tool: SongTool,
  line: Pick<SongLine, 'section' | 'note' | 'key'>,
): boolean {
  return (
    miss.tool === tool && miss.section === line.section && (miss.note ?? -1) === (line.note ?? -1)
  );
}

/** Die Stelle eines gemerkten Eintrags, mit der Tonart, in der sie danebenlag. */
export function lineOf(songId: string, miss: SongMiss): SongLine {
  return {
    songId,
    section: miss.section,
    ...(miss.note !== undefined ? { note: miss.note } : {}),
    ...(miss.key !== undefined ? { key: miss.key } : {}),
  };
}

/** Alle gemerkten Stellen eines Werkzeugs: die am längsten zurückliegenden zuerst. */
export function againLines(records: readonly SongMissSource[], tool: SongTool): SongLine[] {
  return records
    .flatMap((record) =>
      (record.misses ?? []).filter((m) => m.tool === tool).map((miss) => ({ record, miss })),
    )
    .sort(
      (a, b) =>
        a.miss.at - b.miss.at ||
        a.record.songId.localeCompare(b.record.songId) ||
        a.miss.section - b.miss.section ||
        (a.miss.note ?? -1) - (b.miss.note ?? -1),
    )
    .map(({ record, miss }) => lineOf(record.songId, miss));
}

/**
 * Die Stellen für die nächste Runde: die am längsten zurückliegenden zuerst, höchstens
 * {@link AGAIN_MAX} und je Lied eine (jede Stelle einer Runde kommt aus einem anderen Lied). `fits`
 * lässt aus, was das Werkzeug gerade nicht fragen kann, etwa eine Stufe außerhalb der Auswahl.
 * Sie bleibt gemerkt und kommt wieder, sobald sie passt.
 */
export function pickAgain(
  lines: readonly SongLine[],
  fits: (line: SongLine) => boolean,
  max = AGAIN_MAX,
): SongLine[] {
  const out: SongLine[] = [];
  const songs = new Set<string>();
  for (const line of lines) {
    if (out.length >= max) break;
    if (songs.has(line.songId) || !fits(line)) continue;
    songs.add(line.songId);
    out.push(line);
  }
  return out;
}

/**
 * Setzt die wiederkehrenden Stellen an zufällige Plätze zwischen die neuen. Die Reihenfolge der
 * neuen bleibt, und ohne wiederkehrende Stellen zieht der Zufall nichts.
 */
export function mixIn<T>(
  fresh: readonly T[],
  back: readonly T[],
  rng: { int(min: number, max: number): number },
): T[] {
  const out = [...fresh];
  for (const item of back) out.splice(rng.int(0, out.length), 0, item);
  return out;
}

/** Gemerkte Stellen von zwei Geräten: jede Stelle einmal, mit dem späteren Zeitpunkt. */
export function mergeMisses(local: readonly SongMiss[], incoming: readonly SongMiss[]): SongMiss[] {
  const out: SongMiss[] = [];
  for (const miss of [...local, ...incoming]) {
    const known = out.findIndex((m) => sameLine(m, miss.tool, miss));
    if (known < 0) out.push(miss);
    else if (miss.at > (out[known]?.at ?? 0)) out[known] = miss;
  }
  return out;
}

const TOOLS: ReadonlySet<unknown> = new Set(SONG_TOOLS);

const isIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** Ein Grundton wie „C“, „F#“ oder „Bb“. */
const isTonic = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-G](?:#{1,2}|b{1,2})?$/.test(value);

/**
 * Gemerkte Stellen aus einem Backup: Was nicht passt, fällt weg, doppelte Stellen zählen einmal.
 * Fremde Felder bleiben draußen. Eine unlesbare Tonart fällt allein weg: Die Stelle bleibt.
 */
export function cleanMisses(value: unknown): SongMiss[] {
  if (!Array.isArray(value)) return [];
  const valid: SongMiss[] = [];
  for (const raw of value as unknown[]) {
    if (typeof raw !== 'object' || raw === null) continue;
    const { tool, section, note, key, at } = raw as Record<string, unknown>;
    if (!TOOLS.has(tool) || !isIndex(section)) continue;
    if (typeof at !== 'number' || !Number.isFinite(at)) continue;
    if (note !== undefined && !isIndex(note)) continue;
    valid.push({
      tool: tool as SongTool,
      section,
      ...(note !== undefined ? { note } : {}),
      ...(isTonic(key) ? { key } : {}),
      at,
    });
  }
  return mergeMisses(valid, []);
}
