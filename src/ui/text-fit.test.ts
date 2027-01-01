import { describe, expect, it } from 'vitest';
import { fitEm, fitFont, longestWord, widestWordEm, wordBasis, wordEm } from './text-fit';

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

describe('Breite in der App-Schrift (D-151)', () => {
  const KNOWN =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZäöüÄÖÜß0123456789.,:;!?-–—’'„“”()/&+·…%";

  it('kennt jedes Zeichen der Tabelle mit einer echten Breite', () => {
    for (const char of KNOWN) {
      const em = wordEm(char);
      expect(em, char).toBeGreaterThan(0.2);
      // Das breiteste Zeichen ist das W (gut 1 em).
      expect(em, char).toBeLessThanOrEqual(1.05);
      expect(em, char).not.toBe(0.8);
    }
  });

  it('trifft gemessene Wörter auf wenige Prozent (fett, ohne Laufweite)', () => {
    // Im Browser gemessen (Inter, D-180): Einstellungen 6,650 em, Melodiediktat 6,708 em,
    // Willkommen 6,065 em.
    expect(wordEm('Einstellungen')).toBeCloseTo(6.65, 0);
    expect(wordEm('Einstellungen') / 6.65).toBeGreaterThanOrEqual(0.99);
    expect(wordEm('Melodiediktat') / 6.708).toBeGreaterThanOrEqual(0.99);
    expect(wordEm('Willkommen') / 6.065).toBeLessThan(1.02);
  });

  it('zieht die Laufweite je Zeichen ab', () => {
    expect(wordEm('Ohrwerk', -0.025)).toBeCloseTo(wordEm('Ohrwerk') - 7 * 0.025, 6);
  });

  it('zählt unbekannte Zeichen breit', () => {
    expect(wordEm('♪')).toBe(0.8);
  });

  it('nimmt das breiteste Stück: getrennt an Leerzeichen und nach Bindestrichen', () => {
    expect(widestWordEm('Willkommen bei Ohrwerk')).toBe(wordEm('Willkommen'));
    expect(widestWordEm('Ton-für-Ton')).toBe(wordEm('Ton-'));
    expect(widestWordEm('Dur-Akkorde')).toBe(wordEm('Akkorde'));
    // Am geschützten Leerzeichen bricht nichts um.
    expect(widestWordEm('Üben\u00a02')).toBe(wordEm('Üben\u00a02'));
    expect(widestWordEm('')).toBe(0);
  });

  it('baut die Obergrenze als CSS-Ausdruck', () => {
    const em = (wordEm('Einstellungen') * 0.99 * 1.03).toFixed(3);
    expect(fitFont('Start Einstellungen', { share: 20, room: '4px', weight: 'semibold' })).toBe(
      `calc((20cqi - 4px) / ${em})`,
    );
    expect(fitFont('Lernen', { tracking: -0.025, room: '3.25rem' })).toMatch(
      /^calc\(\(100cqi - 3\.25rem\) \/ \d+\.\d{3}\)$/,
    );
  });

  it('rechnet mit mindestens 1 em, auch für leere oder winzige Texte', () => {
    expect(fitFont('')).toBe('calc((100cqi - 0px) / 1.030)');
    expect(fitFont('i')).toBe('calc((100cqi - 0px) / 1.030)');
  });
});

describe('fitEm', () => {
  it('ist die Zahl hinter fitFont: breitestes Wort mal Gewicht, mit etwas Luft', () => {
    const em = fitEm('Zusammengesetzte Taktarten', { tracking: -0.025 });
    expect(em).toBeCloseTo(widestWordEm('Zusammengesetzte Taktarten', -0.025) * 1.03, 6);
    expect(fitFont('Zusammengesetzte Taktarten', { tracking: -0.025 })).toBe(
      `calc((100cqi - 0px) / ${em.toFixed(3)})`,
    );
  });

  it('rechnet leichtere Schnitte etwas schmaler', () => {
    expect(fitEm('Quartsextakkord', { weight: 'semibold' })).toBeLessThan(fitEm('Quartsextakkord'));
    expect(fitEm('Quartsextakkord', { weight: 'normal' })).toBeLessThan(
      fitEm('Quartsextakkord', { weight: 'semibold' }),
    );
  });

  it('braucht mindestens 1 em', () => {
    expect(fitEm('')).toBeCloseTo(1.03, 6);
    expect(fitEm('a')).toBeCloseTo(1.03, 6);
  });
});
