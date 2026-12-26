import { describe, expect, it } from 'vitest';
import { isBlackKey } from '@/theory/pitch';
import {
  COMPACT_KEY_WIDTH,
  CORE_KEY_WIDTH,
  fitsInRow,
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

  it('Kernbereich: neun weiße Tasten (e¹ bis f²) stehen ab 360 px in einer Reihe (D-157)', () => {
    // Innenbreite der Klaviatur bei Echo, gemessen bei 430, 375, 360 und 320 px Bildschirmbreite.
    for (const inner of [380, 325, 310]) {
      expect(keyboardRows(64, 77, inner, CORE_KEY_WIDTH)).toEqual([[64, 77]]);
      expect(fitsInRow(9, inner, CORE_KEY_WIDTH)).toBe(true);
    }
    // Mit der üblichen Mindestbreite wären es bei 375 px zwei Reihen.
    expect(keyboardRows(64, 77, 325, ROW_KEY_WIDTH)).toHaveLength(2);
    // Bei 320 px bleiben es zwei Reihen, getrennt vor c².
    expect(keyboardRows(64, 77, 270, CORE_KEY_WIDTH)).toEqual([
      [64, 71],
      [72, 77],
    ]);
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

  it('linke Hand im Lead Sheet (G bis A, 9 weiße Tasten) auf dem Handy: eine Reihe, die passt', () => {
    // Früher: eine Reihe laut Aufteilung, aber ohne Stauchung gezeichnet → 396 px auf 358 px,
    // die tiefsten Tasten lagen außerhalb des Bildschirms.
    expect(keyboardRows(43, 57, 358)).toEqual([[43, 57]]);
    expect(fitsInRow(9, 358)).toBe(true);
    expect(fitsInRow(9, 320)).toBe(false);
    expect(fitsInRow(9, 0)).toBe(false);
  });

  it('jede Reihe, die die Aufteilung zulässt, passt auch beim Zeichnen in die Breite', () => {
    for (const minKey of [ROW_KEY_WIDTH, COMPACT_KEY_WIDTH]) {
      for (let width = 280; width <= 1000; width += 6) {
        for (let low = 21; low <= 72; low += 1) {
          for (let span = 5; span <= 30; span += 1) {
            const high = low + span;
            const rows = keyboardRows(low, high, width, minKey);
            // Die einzelne „zu große“ Reihe (sehr großer Umfang) darf scrollen.
            if (
              rows.length === 1 &&
              whitesIn([low, high]) > Math.floor(width / (minKey * ROW_SQUEEZE))
            )
              continue;
            const widest = Math.max(...rows.map(whitesIn));
            expect(
              fitsInRow(widest, width, minKey),
              `${String(low)}–${String(high)} @ ${String(width)}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('sehr große Umfänge bleiben eine scrollbare Reihe', () => {
    expect(keyboardRows(21, 108, 356)).toEqual([[21, 108]]);
    expect(MAX_ROWS).toBeGreaterThanOrEqual(3);
  });
});
