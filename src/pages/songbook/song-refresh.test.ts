import { describe, expect, it } from 'vitest';
import type { SongProgressRecord } from '@/data/db';
import { songRefreshState } from './song-refresh';

const DAY = 86_400_000;
const TODAY = new Date(2026, 11, 20, 12).getTime();

function record(
  songId: string,
  best: Record<string, number>,
  updatedAt: number,
  extra: Partial<SongProgressRecord> = {},
): SongProgressRecord {
  return { songId, foundAt: null, best, resume: null, updatedAt, ...extra };
}

describe('Lieder auffrischen in der Übersicht (D-143)', () => {
  it('fällige Lieder: das am längsten fällige zuerst, in einer Tonart, die sitzt', () => {
    const state = songRefreshState(
      [
        record('haenschen', { C: 4, G: 1 }, TODAY - 10 * DAY),
        record('entchen', { C: 0 }, TODAY - 20 * DAY),
        // Noch nicht auswendig: kommt nicht zum Auffrischen.
        record('jakob', { C: 3 }, TODAY - 30 * DAY),
        // Ein Lied, das es (in dieser Version) nicht gibt, fällt weg.
        record('gibt-es-nicht', { C: 0 }, TODAY - 30 * DAY),
      ],
      TODAY,
    );
    expect(
      state.due.map((e) => [e.def.id, e.key.tonic, e.original, (TODAY - e.lastPlayed) / DAY]),
    ).toEqual([
      ['entchen', 'C', true, 20],
      ['haenschen', 'G', false, 10],
    ]);
    expect(state.next).toBeNull();
    expect(state.memorized).toBe(2);
  });

  it('nichts fällig: nennt das Lied, das als Nächstes dran ist', () => {
    const state = songRefreshState(
      [record('entchen', { C: 0 }, TODAY), record('mary', { C: 1 }, TODAY - DAY)],
      TODAY,
    );
    expect(state.due).toEqual([]);
    expect(state.next?.def.id).toBe('mary');
    expect(state.next?.at).toBeGreaterThan(TODAY);
    expect(state.memorized).toBe(2);
  });

  it('ohne auswendige Lieder bleibt alles still', () => {
    const state = songRefreshState([record('entchen', { C: 5 }, TODAY - 9 * DAY)], TODAY);
    expect(state).toEqual({ today: TODAY, due: [], next: null, memorized: 0 });
  });
});
