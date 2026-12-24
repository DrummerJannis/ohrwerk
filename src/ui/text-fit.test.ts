import { describe, expect, it } from 'vitest';
import { longestWord, wordBasis } from './text-fit';

describe('text-fit', () => {
  it('findet das längste Wort', () => {
    expect(longestWord('Unter Prüfungsbedingungen')).toBe(19);
    expect(longestWord('Üben')).toBe(4);
    expect(longestWord('')).toBe(0);
  });

  it('zählt Wörter mit geschütztem Leerzeichen zusammen (D-138)', () => {
    expect(longestWord('Üben\u00a02')).toBe(6);
    expect(longestWord('Oktave\u00a0· Mischen 2')).toBe(8);
  });

  it('gibt die Breite in ch mit einem Zeichen Luft', () => {
    expect(wordBasis('Kennenlernen')).toBe('13ch');
  });
});
