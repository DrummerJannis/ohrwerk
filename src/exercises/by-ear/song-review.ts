/**
 * Lieder auffrischen (D-143): Ein auswendig gespieltes Lied bekommt denselben Gedächtnisstand wie
 * eine Lernkarte (FSRS). Jeder Durchgang am Stück ist eine Wiederholung; danach ist das Lied erst
 * nach wachsenden Abständen wieder dran. Hier liegt nur die Logik ohne Speicher und Uhr.
 */

import { dayKey } from '@/learning/streak';
import {
  DAY_MS,
  newMemory,
  reviewMemory,
  type SrsMemory,
  type SrsRating,
} from '@/learning/srs/srs';
import { CLEAN_MAX, cleanKeys, type SongProgress } from './song-progress';

/** Gedächtnisstand eines Liedes: wie bei den Karten, ohne Kartenangaben. */
export type SongReview = SrsMemory;

/**
 * Längster Abstand: Auch ein sicheres Lied ist spätestens nach zwei Monaten wieder dran. Ohne
 * Deckel kämen nach dem dritten Mal ein halbes Jahr und mehr; das ist für Finger zu lang.
 */
export const MAX_SONG_DAYS = 60;

function capped(review: SongReview, now: number): SongReview {
  const latest = now + MAX_SONG_DAYS * DAY_MS;
  if (review.due <= latest) return review;
  return { ...review, due: latest, scheduledDays: MAX_SONG_DAYS };
}

/** Was die Auffrisch-Logik von einem gespeicherten Lied braucht. */
export interface SongReviewSource extends SongProgress {
  songId: string;
  updatedAt: number;
  review?: SongReview | undefined;
}

/** Am Stück ohne Fehler: gut; mit einem Vertipper (oder einer Hilfe): schwer; sonst: vergessen. */
export function songRating(mistakes: number): SrsRating {
  if (mistakes === 0) return 'good';
  if (mistakes <= CLEAN_MAX) return 'hard';
  return 'again';
}

/**
 * Gedächtnisstand eines Liedes. Lieder, die vor D-143 auswendig saßen, haben noch keinen: Sie
 * gelten als einmal gut wiederholt, als sie zuletzt geübt wurden.
 */
export function songReviewOf(record: SongReviewSource | undefined): SongReview | null {
  if (!record) return null;
  if (record.review) return record.review;
  if (cleanKeys(record).length === 0) return null;
  const at = record.updatedAt;
  return reviewMemory(newMemory(at), 'good', at, dayKey(new Date(at)));
}

/**
 * Ein Durchgang am Stück (Melodie aus dem Gedächtnis) als Wiederholung. Bevor das Lied zum ersten
 * Mal auswendig saß, zählt nur der Durchgang, mit dem es sitzt. Wackler in einer Tonart, in der
 * es noch nie saß, sind Transponieren und kein Vergessen; sie ändern nichts. Wie bei den Karten
 * zählt nur der erste Durchgang des Tages.
 */
export function reviewSongRun(
  review: SongReview | null,
  run: { mistakes: number; cleanBefore: boolean },
  now: number,
  day = dayKey(new Date(now)),
): SongReview | null {
  const clean = run.mistakes <= CLEAN_MAX;
  if (review === null) {
    return clean ? reviewMemory(newMemory(now), songRating(run.mistakes), now, day) : null;
  }
  if (!clean && !run.cleanBefore) return review;
  if (review.lastReviewDay === day) return review;
  return capped(reviewMemory(review, songRating(run.mistakes), now, day), now);
}

/** Dran ist ein Lied ab dem geplanten Kalendertag (nicht erst zur Uhrzeit). */
export function isSongDue(review: SongReview, now: number): boolean {
  return dayKey(new Date(review.due)) <= dayKey(new Date(now));
}

export interface SongRefresh {
  songId: string;
  review: SongReview;
  /** Zuletzt als Wiederholung gezählt (oder zuletzt geübt, bei alten Ständen). */
  lastPlayed: number;
}

function refreshes(records: readonly SongReviewSource[]): SongRefresh[] {
  const out: SongRefresh[] = [];
  for (const record of records) {
    const review = songReviewOf(record);
    if (review) {
      out.push({
        songId: record.songId,
        review,
        lastPlayed: review.lastReview ?? record.updatedAt,
      });
    }
  }
  return out;
}

/** Lieder, die heute zum Auffrischen dran sind: am längsten überfällige zuerst. */
export function dueSongs(records: readonly SongReviewSource[], now: number): SongRefresh[] {
  return refreshes(records)
    .filter((r) => isSongDue(r.review, now))
    .sort((a, b) => a.review.due - b.review.due || a.songId.localeCompare(b.songId));
}

/** Das Lied, das als Nächstes dran sein wird (unter denen, die heute noch nicht dran sind). */
export function nextSongRefresh(
  records: readonly SongReviewSource[],
  now: number,
): SongRefresh | null {
  const upcoming = refreshes(records)
    .filter((r) => !isSongDue(r.review, now))
    .sort((a, b) => a.review.due - b.review.due);
  return upcoming[0] ?? null;
}
