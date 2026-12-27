import { describe, expect, it } from 'vitest';
import { noteScore, rhythmScore } from '@/theory/notation';
import { scoreFrame } from './layout';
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
