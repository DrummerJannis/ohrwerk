import { describe, expect, it } from 'vitest';
import { answerGridStyle, balancedColumns, fittingColumns } from './answer-grid';

describe('balancedColumns', () => {
  it('füllt die Reihen gleichmäßig statt einen Nachzügler zu lassen', () => {
    expect(balancedColumns(4, 3)).toBe(2);
    expect(balancedColumns(7, 4)).toBe(4);
    expect(balancedColumns(5, 3)).toBe(3);
    expect(balancedColumns(6, 4)).toBe(3);
    expect(balancedColumns(12, 4)).toBe(4);
  });

  it('nimmt eine Reihe, wenn alles hineinpasst', () => {
    expect(balancedColumns(3, 3)).toBe(3);
    expect(balancedColumns(2, 6)).toBe(2);
    expect(balancedColumns(7, 7)).toBe(7);
  });

  it('bleibt bei Randwerten sinnvoll', () => {
    expect(balancedColumns(0, 3)).toBe(1);
    expect(balancedColumns(5, 0)).toBe(1);
  });
});

describe('answerGridStyle', () => {
  it('setzt je Breite eine eigene Spaltenzahl', () => {
    expect(answerGridStyle(4, [3, 4, 4, 4])).toEqual({
      '--cols-base': '2',
      '--cols-sm': '4',
      '--cols-md': '4',
      '--cols-lg': '4',
    });
  });
});

describe('fittingColumns (große Schrift, D-151)', () => {
  it('zählt, wie viele Knöpfe mit Mindestbreite samt Abstand nebeneinander passen', () => {
    // 272 px Raster, 8 px Abstand: 130 px breite Knöpfe passen zweimal (130 + 8 + 130 = 268).
    expect(fittingColumns(272, 8, 130)).toBe(2);
    expect(fittingColumns(272, 8, 131)).toBe(2);
    expect(fittingColumns(272, 8, 133)).toBe(1);
    expect(fittingColumns(358, 8, 80)).toBe(4);
  });

  it('lässt immer mindestens einen Knopf zu', () => {
    expect(fittingColumns(100, 8, 400)).toBe(1);
  });

  it('setzt ohne Messung keine Grenze', () => {
    expect(fittingColumns(0, 8, 100)).toBe(Infinity);
    expect(fittingColumns(300, 8, 0)).toBe(Infinity);
    expect(fittingColumns(Number.NaN, 8, 100)).toBe(Infinity);
  });
});

describe('answerGridStyle mit Obergrenze', () => {
  it('begrenzt jede Breite auf das, was gerade passt, und füllt die Reihen dabei gleichmäßig', () => {
    expect(answerGridStyle(7, [3, 4, 6, 6], 2)).toEqual({
      '--cols-base': '2',
      '--cols-sm': '2',
      '--cols-md': '2',
      '--cols-lg': '2',
    });
    expect(answerGridStyle(6, [3, 4, 6, 6], 4)).toEqual({
      '--cols-base': '3',
      '--cols-sm': '3',
      '--cols-md': '3',
      '--cols-lg': '3',
    });
  });

  it('ändert ohne Grenze nichts', () => {
    expect(answerGridStyle(7, [3, 4, 6, 6])).toEqual(answerGridStyle(7, [3, 4, 6, 6], Infinity));
  });
});
