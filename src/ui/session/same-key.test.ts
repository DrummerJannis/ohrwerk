import { describe, expect, it } from 'vitest';
import { noteLabel, pitchClassLabel, type NoteNaming, type OctaveNotation } from '@/theory/names';
import { RARE_PITCH_CLASSES, sameKeys, sameKeyText } from './same-key';

const label = (naming: NoteNaming) => (pc: string) => pitchClassLabel(pc, naming);
const de = label('de');

describe('Seltene Tonnamen mit ihrer Taste (D-174)', () => {
  it('findet his, eis, ces, fes und doppelte Vorzeichen, jede Schreibweise einmal', () => {
    expect(sameKeys(['Richtig war: H+: h¹ dis² fisis²'], de)).toEqual([
      { rare: 'F##', plain: 'G' },
    ]);
    expect(sameKeys(['cis¹ his cis¹ dis¹ e¹ dis¹ cis¹ his'], de)).toEqual([
      { rare: 'B#', plain: 'C' },
    ]);
    expect(sameKeys(['fisis eis fisis', 'Ces₁ – Fes'], de).map((f) => f.rare)).toEqual([
      'F##',
      'E#',
      'Cb',
      'Fb',
    ]);
    // Auch auf schwarzen Tasten: eisis ist fis, feses ist es.
    expect(sameKeys(['eisis² feses'], de)).toEqual([
      { rare: 'E##', plain: 'F#' },
      { rare: 'Fbb', plain: 'Eb' },
    ]);
  });

  it('übersieht nichts in jeder Oktav-Schreibweise und Benennung', () => {
    const namings: NoteNaming[] = ['de', 'intl', 'solfege'];
    const octaves: OctaveNotation[] = ['helmholtz', 'scientific'];
    for (const naming of namings) {
      for (const notation of octaves) {
        for (const pc of RARE_PITCH_CLASSES) {
          for (const oct of [1, 2, 3, 4, 6]) {
            const text = `Richtig war: ${noteLabel(`${pc}${String(oct)}`, { naming, octaves: notation })}`;
            const found = sameKeys([text], label(naming));
            expect(
              found.map((f) => f.rare),
              `${naming} ${notation} ${text}`,
            ).toEqual([pc]);
          }
        }
      }
    }
  });

  it('lässt übliche Namen, Tonarten und Wörter in Ruhe', () => {
    const texts = [
      'Richtig war: Des: des¹ f¹ as¹',
      'Gis (As-Dur-Akkord)',
      'Ces-Dur hat sieben Bs, eis-Moll gibt es nicht',
      'Kreis, Eisen, Beweis, dieses',
      'Richtig war: große Terz aufwärts',
      'es¹ ges¹ b¹ – B♭ E♭ – Si♭ Mi♭',
    ];
    expect(sameKeys(texts, de)).toEqual([]);
    expect(sameKeys(texts, label('intl'))).toEqual([]);
    expect(sameKeys(texts, label('solfege'))).toEqual([]);
  });

  it('Satz für die Rückmeldung', () => {
    expect(sameKeyText(['Richtig war: Ais°: ais cis¹ e¹'], de)).toBeNull();
    expect(sameKeyText(['Richtig war: cis² e² gis² his²'], de)).toBe('His ist die Taste C.');
    expect(
      sameKeyText(['Richtig war: H+: h¹ dis² fisis²', 'Deine Antwort: h¹ dis² eis²'], de),
    ).toBe('Fisis ist die Taste G, Eis die Taste F.');
    expect(sameKeyText(['B♯4'], label('intl'))).toBe('B♯ ist die Taste C.');
  });
});
