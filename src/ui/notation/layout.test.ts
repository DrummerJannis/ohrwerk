import { describe, expect, it } from 'vitest';
import { songSheet } from '@/exercises/by-ear/song-sheet';
import { songbookKeys, songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { melodyScore } from '@/theory/melody';
import { noteScore, rhythmScore } from '@/theory/notation';
import type { NoteName } from '@/theory/pitch';
import { barMinWidth, evenLines, layoutLines, scoreFrame } from './layout';

const base = { usable: 500, firstExtra: 100, lineStart: 50 };

describe('layoutLines', () => {
  it('ohne Phrase: so viele Takte je Zeile wie passen', () => {
    expect(layoutLines([120, 120, 120, 120, 120], base)).toEqual([
      [0, 1, 2],
      [3, 4],
    ]);
    // Ein zu breiter Takt steht allein, statt zu verschwinden.
    expect(layoutLines([700, 100], base)).toEqual([[0], [1]]);
  });

  it('mit Phrase: ganze Phrasen je Zeile, sonst halbiert (2 + 2 statt 3 + 1)', () => {
    const eight = Array.from({ length: 8 }, () => 100);
    expect(layoutLines(eight, { ...base, phrase: 4 })).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ]);
    const wide = Array.from({ length: 8 }, () => 130);
    expect(layoutLines(wide, { ...base, phrase: 4 })).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);
    // Etwas zu breit: wird leicht gestaucht statt umbrochen.
    const tight = Array.from({ length: 4 }, () => 108);
    expect(layoutLines(tight, { ...base, phrase: 4 })).toEqual([[0, 1, 2, 3]]);
  });

  it('der Auftakt gehört zur ersten Phrase', () => {
    const bars = [40, 100, 100, 100, 100, 100, 100, 100, 100];
    expect(layoutLines(bars, { ...base, phrase: 4, lead: 1 })).toEqual([
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it('Mindestbreite wächst mit Noten, Punkten und Vorzeichen', () => {
    const note = (value: 1 | 2 | 4 | 8 | 16, names: NoteName[] = ['C4'], dots: 0 | 1 = 0) => ({
      pitches: [60],
      names,
      value,
      dots,
      rest: false,
      tie: false,
      tuplet: null,
      tupletGroup: null,
      beam: null,
    });
    expect(barMinWidth({ notes: [note(1)] })).toBe(70);
    const eighths = barMinWidth({ notes: Array.from({ length: 8 }, () => note(8)) });
    expect(eighths).toBe(8 * 21 + 24);
    expect(barMinWidth({ notes: [...Array.from({ length: 8 }, () => note(8, ['F#4']))] })).toBe(
      eighths + 8 * 9,
    );
    expect(barMinWidth({ notes: [note(4, ['C4'], 1), note(8), note(2)] })).toBe(
      27 + 6 + 21 + 27 + 24,
    );
  });

  it('Vorzeichnung: Fis und Cis in D-Dur brauchen keinen Platz, F und B schon', () => {
    const note = (name: NoteName) => ({
      pitches: [60],
      names: [name],
      value: 4 as const,
      dots: 0 as const,
      rest: false,
      tie: false,
      tuplet: null,
      tupletGroup: null,
      beam: null,
    });
    const plain = barMinWidth({ notes: [note('D4'), note('E4')] }, 2);
    expect(barMinWidth({ notes: [note('F#4'), note('C#5')] }, 2)).toBe(plain);
    expect(barMinWidth({ notes: [note('F4'), note('Bb4')] }, 2)).toBe(plain + 2 * 9);
    // In Es-Dur steht das B vorn, das H braucht ein Auflösungszeichen.
    expect(barMinWidth({ notes: [note('Bb4'), note('B4')] }, -3)).toBe(plain + 9);
  });
});

describe('evenLines: gleichmäßige Zeilen für ein ganzes Lied (D-169)', () => {
  it('vier Takte je Zeile, wenn sie überall passen, die letzte Zeile darf kürzer sein', () => {
    expect(
      evenLines(
        Array.from({ length: 10 }, () => 100),
        base,
      ),
    ).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9],
    ]);
  });

  it('der Auftakt steht zusätzlich vorn in der ersten Zeile', () => {
    expect(evenLines([40, ...Array.from({ length: 8 }, () => 100)], { ...base, lead: 1 })).toEqual([
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it('passen vier Takte nicht überall, stehen überall zwei (nicht 2 + 2 + 4)', () => {
    const bars = [130, 130, 130, 130, 110, 110, 110, 110];
    // Phrasenweise gefüllt, stünden die schmalen Takte zu viert in einer Zeile.
    expect(layoutLines(bars, { ...base, phrase: 4 })).toEqual([
      [0, 1],
      [2, 3],
      [4, 5, 6, 7],
    ]);
    expect(evenLines(bars, base)).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);
  });

  it('passt nur die erste Zeile bei zwei Takten nicht, wird nur sie geteilt', () => {
    const bars = [100, 200, 200, 150, 150, 150, 150];
    expect(evenLines(bars, { ...base, lead: 1 })).toEqual([[0, 1], [2], [3, 4], [5, 6]]);
  });

  it('passen nicht einmal zwei Takte, steht jeder Takt allein (der Auftakt beim ersten)', () => {
    expect(evenLines([60, 300, 300, 300], { ...base, lead: 1 })).toEqual([[0, 1], [2], [3]]);
  });

  /** Gleich viele Takte je Zeile (ohne Auftakt), höchstens die erste geteilt, die letzte kürzer. */
  function even(counts: readonly number[]): boolean {
    return [4, 2, 1].some((per) => {
      const rest =
        per === 2 && counts[0] === 1 && counts[1] === 1 ? [2, ...counts.slice(2)] : counts;
      return rest.every((n, i) => (i === rest.length - 1 ? n >= 1 && n <= per : n === per));
    });
  }

  const cases = SONGS.flatMap((def) =>
    songbookKeys(def.mode).map((key) => ({ def, key, name: `${def.id} in ${key.tonic}` })),
  );

  it.each(cases)(
    '$name: gleichmäßige Zeilen am Handy (auch große Schrift) und am Mac',
    ({ def, key }) => {
      const sheet = songSheet(songInKey(def.id, key));
      const score = melodyScore(sheet.melody, {
        clef: 'treble',
        signature: sheet.signature,
        texts: sheet.chords,
        even: true,
      });
      const lead = score.lead ?? 0;
      expect(lead).toBe(sheet.melody.pickup > 0 ? 1 : 0);
      for (const width of [398, 382, 688]) {
        const counts = scoreFrame(score, width).lines.map(
          (line, i) => line.length - (i === 0 ? lead : 0),
        );
        expect(even(counts), `${String(width)} px: ${counts.join(', ')}`).toBe(true);
      }
    },
  );
});

describe('scoreFrame: Platz eines Notenbilds ohne VexFlow (D-162)', () => {
  const twoBars = rhythmScore({
    meter: '4/4',
    bars: [
      ['q', 'q', 'q', 'q'],
      ['h', 'h'],
    ],
  });

  it('Rhythmus: 84 px je Zeile, Noten: 120 px je Zeile und 10 px Rand oben und unten', () => {
    expect(scoreFrame(twoBars, 360).lines).toHaveLength(1);
    expect(scoreFrame(twoBars, 360).height).toBe(84);
    const treble = noteScore('treble', 60);
    expect(scoreFrame(treble, 360).height).toBe(140);
  });

  it('bricht schmal um und wächst je Zeile', () => {
    const eight = rhythmScore({
      meter: '4/4',
      bars: Array.from({ length: 8 }, () => ['88', '88', '88', '88']),
    });
    const frame = scoreFrame(eight, 360);
    expect(frame.lines.length).toBeGreaterThan(1);
    expect(frame.height).toBe(frame.lines.length * 84);
    expect(frame.lines.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('verkleinert: Höhe mal Faktor, Zeilen wie bei voller Breite', () => {
    const block = rhythmScore({ meter: '4/4', bars: [['w']] });
    expect(scoreFrame(block, 120, 0.72).height).toBeCloseTo(84 * 0.72);
    expect(scoreFrame(twoBars, 120, 0.72).height).toBeCloseTo(2 * 84 * 0.72);
    expect(scoreFrame(twoBars, 120, 0.72).lines).toEqual(scoreFrame(twoBars, 120 / 0.72).lines);
  });
});
