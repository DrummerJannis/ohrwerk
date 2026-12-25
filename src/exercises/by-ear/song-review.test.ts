import { describe, expect, it } from 'vitest';
import { DAY_MS } from '@/learning/srs/srs';
import {
  dueSongs,
  isSongDue,
  MAX_SONG_DAYS,
  nextSongRefresh,
  reviewSongRun,
  songRating,
  songReviewOf,
  type SongReview,
  type SongReviewSource,
} from './song-review';
import { refreshKey } from './songbook';

const START = new Date(2026, 11, 1, 19, 0, 0).getTime();

function days(review: SongReview, from: number): number {
  return (review.due - from) / DAY_MS;
}

function source(songId: string, extra: Partial<SongReviewSource> = {}): SongReviewSource {
  return { songId, foundAt: START, best: {}, resume: null, updatedAt: START, ...extra };
}

describe('Lieder auffrischen (D-143)', () => {
  it('bewertet wie bei den Karten: ohne Fehler gut, ein Vertipper schwer, mehr vergessen', () => {
    expect(songRating(0)).toBe('good');
    expect(songRating(1)).toBe('hard');
    expect(songRating(2)).toBe('again');
    expect(songRating(7)).toBe('again');
  });

  it('beginnt erst, wenn das Lied zum ersten Mal auswendig sitzt', () => {
    expect(reviewSongRun(null, { mistakes: 4, cleanBefore: false }, START)).toBeNull();
    const first = reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START);
    expect(first).not.toBeNull();
    if (!first) return;
    expect(first.reps).toBe(1);
    expect(first.lastReview).toBe(START);
    // Ein paar Tage später wieder dran, nicht schon morgen und nicht erst in Wochen.
    expect(days(first, START)).toBeGreaterThanOrEqual(2);
    expect(days(first, START)).toBeLessThanOrEqual(5);
    expect(isSongDue(first, START + DAY_MS)).toBe(false);
  });

  it('zählt nur den ersten Durchgang am Tag', () => {
    const first = reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START);
    const again = reviewSongRun(first, { mistakes: 0, cleanBefore: true }, START + 3_600_000);
    expect(again).toEqual(first);
    const wobbly = reviewSongRun(first, { mistakes: 5, cleanBefore: true }, START + 7_200_000);
    expect(wobbly).toEqual(first);
  });

  it('jedes sichere Auffrischen hält länger, höchstens zwei Monate', () => {
    let review = reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START);
    let now = START;
    const gaps: number[] = [];
    for (let i = 0; i < 5 && review; i++) {
      now = review.due;
      review = reviewSongRun(review, { mistakes: 0, cleanBefore: true }, now);
      if (review) gaps.push(Math.round(days(review, now)));
    }
    expect(gaps).toHaveLength(5);
    // Erst deutlich länger (3 → 14 → 57 Tage), dann gedeckelt.
    expect(gaps[0]).toBeGreaterThan(7);
    expect(gaps[1]).toBeGreaterThan(gaps[0] ?? 0);
    expect(gaps.slice(2)).toEqual([MAX_SONG_DAYS, MAX_SONG_DAYS, MAX_SONG_DAYS]);
    expect(review?.scheduledDays).toBe(MAX_SONG_DAYS);
  });

  it('mit einem Vertipper wachsen die Abstände langsamer', () => {
    let review = reviewSongRun(null, { mistakes: 1, cleanBefore: false }, START);
    let now = START;
    const gaps = [review ? Math.round(days(review, now)) : 0];
    for (let i = 0; i < 3 && review; i++) {
      now = review.due;
      review = reviewSongRun(review, { mistakes: 1, cleanBefore: true }, now);
      if (review) gaps.push(Math.round(days(review, now)));
    }
    expect(gaps).toEqual([2, 4, 9, 15]);
  });

  it('Wackler in einer sicheren Tonart: bald wieder dran', () => {
    const first = reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START);
    const later = first ? first.due : START;
    const steady = reviewSongRun(first, { mistakes: 0, cleanBefore: true }, later);
    if (!steady) throw new Error('kein Stand');
    const forgot = reviewSongRun(steady, { mistakes: 3, cleanBefore: true }, steady.due);
    if (!forgot) throw new Error('kein Stand');
    expect(forgot.lapses).toBe(1);
    expect(days(forgot, steady.due)).toBeLessThanOrEqual(2);
    expect(days(forgot, steady.due)).toBeLessThan(days(steady, later));
  });

  it('Wackler in einer neuen Tonart sind Transponieren und kein Vergessen', () => {
    const first = reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START);
    const next = first ? first.due : START;
    expect(reviewSongRun(first, { mistakes: 4, cleanBefore: false }, next)).toEqual(first);
    // Sitzt es auch in der neuen Tonart, ist das ein sicheres Auffrischen.
    const clean = reviewSongRun(first, { mistakes: 0, cleanBefore: false }, next);
    expect(clean?.reps).toBe(2);
  });

  it('alte Stände ohne Plan: auswendig gilt als zuletzt geübt, sonst noch kein Plan', () => {
    const old = source('alle-voegel', { best: { C: 0 }, updatedAt: START });
    const review = songReviewOf(old);
    expect(review?.lastReview).toBe(START);
    expect(review && days(review, START)).toBeGreaterThanOrEqual(2);
    expect(songReviewOf(source('kuckuck', { best: { C: 3 } }))).toBeNull();
    expect(songReviewOf(undefined)).toBeNull();
    const stored = reviewSongRun(null, { mistakes: 1, cleanBefore: false }, START + DAY_MS);
    expect(songReviewOf({ ...old, review: stored ?? undefined })).toEqual(stored);
  });

  it('dran ab dem geplanten Tag, nicht erst zur Uhrzeit', () => {
    const evening = new Date(2026, 11, 10, 21, 30).getTime();
    const review = { ...reviewSongRun(null, { mistakes: 0, cleanBefore: false }, START) };
    const due = { ...review, due: evening } as SongReview;
    expect(isSongDue(due, new Date(2026, 11, 10, 7, 0).getTime())).toBe(true);
    expect(isSongDue(due, new Date(2026, 11, 9, 23, 59).getTime())).toBe(false);
  });

  it('listet fällige Lieder, die überfälligsten zuerst, und nennt das nächste', () => {
    const plan = (mistakes: number, at: number) =>
      reviewSongRun(null, { mistakes, cleanBefore: false }, at) ?? undefined;
    const records = [
      source('a', { best: { C: 0 }, review: plan(0, START) }),
      source('b', { best: { C: 0 }, review: plan(0, START - 20 * DAY_MS) }),
      source('c', { best: { C: 2 } }),
      source('d', { best: { C: 0 }, review: plan(0, START + 10 * DAY_MS) }),
    ];
    const now = START + 4 * DAY_MS;
    expect(dueSongs(records, now).map((r) => r.songId)).toEqual(['b', 'a']);
    expect(dueSongs(records, START).map((r) => r.songId)).toEqual(['b']);
    expect(nextSongRefresh(records, now)?.songId).toBe('d');
    expect(nextSongRefresh(records.slice(0, 3), now)).toBeNull();
    const b = dueSongs(records, now)[0];
    expect(b?.lastPlayed).toBe(START - 20 * DAY_MS);
  });

  it('frischt in der Originaltonart auf, sonst in der ersten sicheren', () => {
    const none = { foundAt: null, best: {}, resume: null };
    expect(refreshKey('major', none)).toEqual({ tonic: 'C', mode: 'major' });
    expect(refreshKey('major', { ...none, best: { C: 1, G: 0 } }).tonic).toBe('C');
    expect(refreshKey('major', { ...none, best: { C: 3, D: 0, G: 1 } }).tonic).toBe('G');
    expect(refreshKey('minor', { ...none, best: { A: 0 } })).toEqual({ tonic: 'A', mode: 'minor' });
  });
});
