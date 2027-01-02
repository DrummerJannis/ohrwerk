import { liveQuery } from 'dexie';
import { useMemo, useSyncExternalStore } from 'react';
import { db, type SongProgressRecord } from '@/data/db';
import { primedQuery } from '@/data/primed';
import { dueSongs, nextSongRefresh, songReviewOf } from '@/exercises/by-ear/song-review';
import { keySlug, originalKey, refreshKey } from '@/exercises/by-ear/songbook';
import { SONGS, type SongDef } from '@/exercises/by-ear/songs';
import type { KeyRef } from '@/theory/keys';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { dateOf } from '@/ui/stats/format';

/** Ein Lied, das zum Auffrischen dran ist (D-143). */
export interface RefreshEntry {
  def: SongDef;
  /** Tonart zum Auffrischen: das Original, falls es sitzt, sonst die erste sichere. */
  key: KeyRef;
  /** Ob das die Originaltonart ist (sonst nennt die Anzeige sie). */
  original: boolean;
  /** Zuletzt am Stück gespielt (oder zuletzt geübt, bei alten Ständen). */
  lastPlayed: number;
}

export interface SongRefreshState {
  /** Heute, als Zeitpunkt: Fällig und „vor 3 Tagen“ zählen nach Kalendertagen. */
  today: number;
  /** Fällige Lieder, das am längsten fällige zuerst. */
  due: RefreshEntry[];
  /** Wenn nichts fällig ist: das nächste Lied und wann es dran ist. */
  next: { def: SongDef; at: number } | null;
  /** Wie viele Lieder aufgefrischt werden (alle, die auswendig sitzen). */
  memorized: number;
}

const SONG_BY_ID = new Map(SONGS.map((s) => [s.id, s]));

/** Was im Liederbuch gerade zum Auffrischen dran ist; Lieder, die es nicht mehr gibt, fallen weg. */
export function songRefreshState(
  records: readonly SongProgressRecord[],
  today: number,
): SongRefreshState {
  const known = records.filter((r) => SONG_BY_ID.has(r.songId));
  const byId = new Map(known.map((r) => [r.songId, r]));
  const due = dueSongs(known, today).flatMap(({ songId, lastPlayed }) => {
    const def = SONG_BY_ID.get(songId);
    if (!def) return [];
    const key = refreshKey(def.mode, byId.get(songId));
    const original = keySlug(key) === keySlug(originalKey(def.mode));
    return [{ def, key, original, lastPlayed }];
  });
  const upcoming = due.length === 0 ? nextSongRefresh(known, today) : null;
  const nextDef = upcoming ? SONG_BY_ID.get(upcoming.songId) : undefined;
  return {
    today,
    due,
    next: upcoming && nextDef ? { def: nextDef, at: upcoming.review.due } : null,
    memorized: known.filter((r) => songReviewOf(r) !== null).length,
  };
}

/*
 * Fortschritt aller Lieder, ständig aktuell im Speicher. Daten, die erst nach dem Seitenwechsel
 * ankommen, zeichnet React erst nach dem Übergang (View Transitions, D-133): Dann spränge die
 * Liste um den Auffrisch-Abschnitt nach unten. Mit diesem Vorrat steht alles schon im ersten Bild.
 * Die Abfrage startet beim ersten Gebrauch und läuft danach weiter, auch während des Spielens.
 */
let latestSongs: readonly SongProgressRecord[] | undefined;
let watching: { unsubscribe(): void } | null = null;
const listeners = new Set<() => void>();

function subscribeSongs(listener: () => void): () => void {
  listeners.add(listener);
  watching ??= liveQuery(() => db.songProgress.toArray()).subscribe({
    next: (rows) => {
      latestSongs = rows;
      for (const notify of listeners) notify();
    },
    error: () => {
      // Beim nächsten Gebrauch neu verbinden (etwa nach dem Zurückspielen eines Backups).
      watching = null;
    },
  });
  return () => {
    listeners.delete(listener);
  };
}

const songsSnapshot = () => latestSongs;

/**
 * Für den Loader einer Seite (D-189): startet den Vorrat und meldet sich, sobald der erste Stand
 * da ist (oder sofort, wenn er schon da ist).
 */
export const songsQuery = primedQuery(
  'songs',
  () =>
    new Promise<readonly SongProgressRecord[]>((resolve) => {
      if (latestSongs) {
        resolve(latestSongs);
        return;
      }
      const stop = subscribeSongs(() => {
        if (!latestSongs) return;
        stop();
        resolve(latestSongs);
      });
    }),
);

/** Fortschritt aller Lieder; undefined nur, bis die allererste Abfrage zurück ist. */
export function useSongProgress(): readonly SongProgressRecord[] | undefined {
  return useSyncExternalStore(subscribeSongs, songsSnapshot);
}

/** Was zum Auffrischen dran ist; rechnet neu, wenn ein neuer Tag beginnt. */
export function useSongRefresh(): SongRefreshState | undefined {
  const day = useDayKey();
  const records = useSongProgress();
  return useMemo(
    () => (records ? songRefreshState(records, dateOf(day).getTime()) : undefined),
    [records, day],
  );
}
