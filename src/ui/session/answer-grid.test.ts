import { describe, expect, it } from 'vitest';
import { answerGridStyle, balancedColumns } from './answer-grid';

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
