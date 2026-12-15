import { describe, expect, it } from 'vitest';
import { isBlackKey } from '@/theory/pitch';
import {
  COMPACT_KEY_WIDTH,
  keyboardRows,
  MAX_ROWS,
  ROW_KEY_WIDTH,
  ROW_SQUEEZE,
} from './keyboard-rows';

const whitesIn = ([low, high]: readonly [number, number]) => {
  let n = 0;
  for (let m = low; m <= high; m++) if (!isBlackKey(m)) n++;
  return n;
};

describe('keyboardRows', () => {
  it('eine Reihe, wenn die Klaviatur in die Breite passt oder die Breite unbekannt ist', () => {
    expect(keyboardRows(48, 72, 800)).toEqual([[48, 72]]);
    expect(keyboardRows(48, 72, 0)).toEqual([[48, 72]]);
  });

  it('bricht auf dem Handy in Reihen um, nur vor C oder F, lückenlos und ausgewogen', () => {
    // Intervalle spielen: Startton ±14 Halbtöne (17 weiße Tasten) auf 356 px.
    const rows = keyboardRows(46, 74, 356);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows[0]?.[0]).toBe(46);
    expect(rows.at(-1)?.[1]).toBe(74);
    const perRow = Math.floor(356 / (ROW_KEY_WIDTH * ROW_SQUEEZE));
    rows.forEach((row, i) => {
      expect(whitesIn(row)).toBeLessThanOrEqual(perRow);
      const next = rows[i + 1];
      if (next) {
        expect(next[0]).toBe(row[1] + 1);
        expect([0, 5]).toContain(next[0] % 12);
      }
    });
    const sizes = rows.map(whitesIn);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(3);
  });

  it('zwei Oktaven auf iPhone-Breite: zwei bequeme Reihen', () => {
    const rows = keyboardRows(48, 72, 380);
    expect(rows).toEqual([
      [48, 59],
      [60, 72],
    ]);
  });

  it('Querformat: schmalere Tasten, dafür eine Reihe', () => {
    expect(keyboardRows(48, 84, 760, COMPACT_KEY_WIDTH)).toEqual([[48, 84]]);
    expect(keyboardRows(48, 84, 760).length).toBeGreaterThan(1);
  });

  it('Akkord-Klaviatur (f bis g²) auf 358 px: zwei Reihen statt drei', () => {
    expect(keyboardRows(53, 79, 358)).toEqual([
      [53, 64],
      [65, 79],
    ]);
  });

  it('sehr große Umfänge bleiben eine scrollbare Reihe', () => {
    expect(keyboardRows(21, 108, 356)).toEqual([[21, 108]]);
    expect(MAX_ROWS).toBeGreaterThanOrEqual(3);
  });
});
