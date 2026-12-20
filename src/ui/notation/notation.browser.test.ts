import { describe, expect, it } from 'vitest';
import { rhythmScore } from '@/theory/notation';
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
