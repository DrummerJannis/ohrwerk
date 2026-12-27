import { describe, expect, it } from 'vitest';
import { songSheet } from '@/exercises/by-ear/song-sheet';
import { songbookKeys, songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { melodyScore } from '@/theory/melody';
import { noteScore, rhythmScore } from '@/theory/notation';
import { barMinWidth, scoreFrame } from './layout';
import { renderScore, whenFontsReady } from './vexflow-renderer';

const COLORS = { fg: 'currentColor', right: 'green', wrong: 'red' };

async function render(meter: string, bars: string[][]): Promise<HTMLElement> {
  await whenFontsReady();
  const element = document.createElement('div');
  document.body.append(element);
  renderScore(
    element,
    { ...rhythmScore({ meter, bars }, { time: false }), end: 'none' },
    120,
    COLORS,
    0.72,
  );
  return element;
}

describe('Notenbild: Bindebögen', () => {
  it('zeichnet den Bogen auch ohne Folgenote (Baustein auf dem Knopf)', async () => {
    for (const id of ['q~', '88~']) {
      const element = await render('4/4', [[id]]);
      expect(element.querySelectorAll('.vf-stavetie').length, id).toBe(1);
      element.remove();
    }
  });

  it('ohne Bindebogen kein Bogen', async () => {
    const element = await render('4/4', [['q', '88']]);
    expect(element.querySelectorAll('.vf-stavetie').length).toBe(0);
    element.remove();
  });

  it('zeichnet den Bogen zur nächsten Note', async () => {
    const element = await render('4/4', [['q~', 'q', '88~', 'q']]);
    expect(element.querySelectorAll('.vf-stavetie').length).toBe(2);
    element.remove();
  });
});

/** Ein Lied als Notenbild, wie es die Liedseite zeigt (D-169). */
function sheetScore(id: string, tonic: string, withChords = true) {
  const def = SONGS.find((song) => song.id === id);
  const key = def && songbookKeys(def.mode).find((k) => k.tonic === tonic);
  if (!key) throw new Error(`${id} in ${tonic} gibt es nicht`);
  const sheet = songSheet(songInKey(id, key));
  return {
    sheet,
    score: melodyScore(sheet.melody, {
      clef: 'treble',
      signature: sheet.signature,
      even: true,
      ...(withChords ? { texts: sheet.chords } : {}),
    }),
  };
}

describe('Notenbild: Akkorde und Takte (D-169)', () => {
  it('Akkorde stehen je Zeile auf einer Höhe über den Noten, ohne sich zu überdecken', async () => {
    await whenFontsReady();
    for (const [id, tonic] of [
      ['geburtstag', 'C'],
      ['jingle', 'D'],
      ['amazing', 'Eb'],
      // Der höchste Ton aller Lieder (B5): Der Akkord darüber bleibt im Bild.
      ['stille-nacht', 'F'],
      ['greensleeves', 'F#'],
    ] as const) {
      const { sheet, score } = sheetScore(id, tonic);
      for (const width of [398, 688]) {
        const label = `${id} in ${tonic}, ${String(width)} px`;
        const element = document.createElement('div');
        document.body.append(element);
        const { bars } = renderScore(element, score, width, COLORS);
        const texts = [...element.querySelectorAll<SVGTextElement>('.vf-score-text text')];
        expect(
          texts.map((t) => t.textContent),
          label,
        ).toEqual(sheet.chords.filter((c) => c !== null));
        // Je Takt ein Kasten, alle innerhalb des Bilds, in einer Zeile nebeneinander.
        expect(bars, label).toHaveLength(score.bars.length);
        const svg = element.querySelector('svg');
        expect(Number(svg?.getAttribute('height')), label).toBeCloseTo(
          scoreFrame(score, width).height,
        );
        bars.slice(1).forEach((b, i) => {
          const a = bars[i];
          if (a?.y === b.y) {
            expect(b.x, `${label}: Takt ${String(i + 1)}`).toBeGreaterThanOrEqual(
              a.x + a.width - 0.5,
            );
          }
        });
        // Texte einer Zeile: gleiche Grundlinie, nebeneinander, innerhalb eines Taktkastens.
        const boxes = texts.map((t) => t.getBBox());
        for (let i = 1; i < boxes.length; i++) {
          const [a, b] = [boxes[i - 1], boxes[i]];
          if (a && b && Math.abs(a.y - b.y) < 1) {
            expect(b.x, `${label}: Akkord ${String(i)}`).toBeGreaterThanOrEqual(a.x + a.width);
          }
        }
        for (const box of boxes) {
          expect(box.y, `${label}: Akkord oben abgeschnitten`).toBeGreaterThanOrEqual(0);
          const inside = bars.some(
            (bar) => box.y >= bar.y - 1 && box.y + box.height <= bar.y + bar.height + 1,
          );
          expect(inside, `${label}: Akkord bei ${String(Math.round(box.x))}`).toBe(true);
        }
        element.remove();
      }
    }
  });

  it('eine kurze letzte Zeile steht so dicht wie die Zeile davor', async () => {
    await whenFontsReady();
    const { score } = sheetScore('entchen', 'C', false);
    const width = 688;
    expect(scoreFrame(score, width).lines.map((line) => line.length)).toEqual([4, 4, 2]);
    const element = document.createElement('div');
    document.body.append(element);
    const { bars } = renderScore(element, score, width, COLORS);
    // Der zweite Takt einer Zeile trägt keinen Schlüssel: Breite je Mindestbreite vergleichen.
    const density = (index: number) =>
      (bars[index]?.width ?? 0) / barMinWidth(score.bars[index] ?? { notes: [] });
    expect(density(9)).toBeCloseTo(density(5), 1);
    const last = bars[9];
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThan(width * 0.75);
    element.remove();
  });
});

describe('Notenbild: freigehaltener Platz (D-162)', () => {
  it('das gezeichnete Bild ist genau so hoch wie vorher freigehalten', async () => {
    await whenFontsReady();
    const scores = [
      rhythmScore({ meter: '4/4', bars: [['q', 'q', 'h'], ['w']] }),
      rhythmScore({
        meter: '3/4',
        bars: Array.from({ length: 6 }, () => ['88', '88', '88']),
      }),
      noteScore('treble', 64),
      noteScore('bass', 43, 2),
    ];
    for (const score of scores) {
      for (const [width, scale] of [
        [360, 1],
        [200, 1],
        [120, 0.72],
      ] as const) {
        const element = document.createElement('div');
        document.body.append(element);
        renderScore(element, score, width, COLORS, scale);
        const svg = element.querySelector('svg');
        const label = `${score.clef} ${String(width)} px`;
        expect(svg, label).not.toBeNull();
        expect(Number(svg?.getAttribute('height')), label).toBeCloseTo(
          scoreFrame(score, width, scale).height,
        );
        element.remove();
      }
    }
  });
});
