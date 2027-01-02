import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BarChart, type BarDatum } from './BarChart';
import { SCRUB_HOLD_MS } from './chart-scrub';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const DATA: BarDatum[] = DAYS.map((day, i) => ({
  key: `2027-01-0${String(i + 1)}`,
  axis: day,
  label: `${day} 0${String(i + 1)}.01.`,
  value: i === 1 ? null : (i + 1) * 3,
  display: `${String((i + 1) * 3)} min`,
}));

/** Das Diagramm liegt ab x = 0 und ist 350 px breit: je Säule 50 px. */
function plotOf(container: HTMLElement): HTMLElement {
  const plot = container.querySelector<HTMLElement>('[data-chart]');
  if (!plot) throw new Error('Kein Diagramm');
  return plot;
}

function pointer(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerLeave',
  target: Element,
  x: number,
  { pointerType = 'touch', y = 40, id = 1 }: { pointerType?: string; y?: number; id?: number } = {},
) {
  fireEvent[type](target, { pointerId: id, pointerType, isPrimary: true, clientX: x, clientY: y });
}

function tap(target: Element, x: number) {
  pointer('pointerDown', target, x);
  pointer('pointerUp', target, x);
}

const callout = () => document.querySelector('[data-chart-callout]');

describe('BarChart mit dem Finger ablesen (D-188)', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 350,
      bottom: 200,
      width: 350,
      height: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(350);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function renderChart() {
    return render(
      <div>
        <h2>Woche</h2>
        <BarChart
          data={DATA}
          caption="Letzte 7 Tage"
          labelHeader="Tag"
          valueHeader="Übungszeit"
          current={DATA[6]?.key}
        />
      </div>,
    );
  }

  it('in Ruhe keine Anzeige', () => {
    renderChart();
    expect(callout()).toBeNull();
  });

  it('Antippen zeigt den Wert der Säule, noch einmal Antippen nimmt ihn weg', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    tap(plot, 120);
    expect(callout()?.textContent).toBe('Mi 03.01.: 9 min');
    tap(plot, 130);
    expect(callout()).toBeNull();
  });

  it('eine Säule ohne Daten sagt das', () => {
    const { container } = renderChart();
    tap(plotOf(container), 60);
    expect(callout()?.textContent).toBe('Di 02.01.: –');
  });

  it('die gewählte Säule tritt hervor, die anderen zurück', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    const bars = () => [...plot.querySelectorAll('li > span.bg-accent')];
    // In Ruhe ist nur „heute“ (die letzte Säule) voll.
    expect(bars().filter((bar) => bar.classList.contains('opacity-80'))).toHaveLength(6);
    tap(plot, 120);
    const faded = bars().filter((bar) => bar.classList.contains('opacity-40'));
    expect(faded).toHaveLength(6);
    expect(bars()[2]?.classList.contains('opacity-40')).toBe(false);
  });

  it('seitlich entlanggefahren wandert die Anzeige mit und bleibt nach dem Loslassen', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    pointer('pointerDown', plot, 10);
    pointer('pointerMove', plot, 40);
    expect(callout()?.textContent).toBe('Mo 01.01.: 3 min');
    pointer('pointerMove', plot, 340);
    expect(callout()?.textContent).toBe('So 07.01.: 21 min');
    pointer('pointerUp', plot, 340);
    expect(callout()?.textContent).toBe('So 07.01.: 21 min');
  });

  it('beim Entlangfahren scrollt die Seite nicht mit, beim senkrechten Wischen schon', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    pointer('pointerDown', plot, 10);
    pointer('pointerMove', plot, 60);
    const held = fireEvent.touchMove(plot);
    expect(held).toBe(false);
    pointer('pointerUp', plot, 60);

    pointer('pointerDown', plot, 200, { y: 40 });
    pointer('pointerMove', plot, 202, { y: 80 });
    const scrolled = fireEvent.touchMove(plot);
    expect(scrolled).toBe(true);
  });

  it('liegen gelassen zeigt sie den Wert schon vor dem Loslassen', () => {
    vi.useFakeTimers();
    const { container } = renderChart();
    const plot = plotOf(container);
    pointer('pointerDown', plot, 220);
    expect(callout()).toBeNull();
    act(() => {
      vi.advanceTimersByTime(SCRUB_HOLD_MS);
    });
    expect(callout()?.textContent).toBe('Fr 05.01.: 15 min');
  });

  it('ein Tippen woanders nimmt die Anzeige weg', () => {
    const { container } = renderChart();
    tap(plotOf(container), 120);
    expect(callout()).not.toBeNull();
    fireEvent.pointerDown(screen.getByRole('heading', { name: 'Woche' }));
    expect(callout()).toBeNull();
  });

  it('steht über ihrer Säule und bleibt am Rand ganz im Diagramm', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    // Mitte von Säule 3: 175 px, Anzeige 120 px breit.
    tap(plot, 170);
    expect((callout() as HTMLElement).style.left).toBe('115px');
    tap(plot, 340);
    expect((callout() as HTMLElement).style.left).toBe('230px');
    tap(plot, 5);
    expect((callout() as HTMLElement).style.left).toBe('0px');
  });

  it('rückt mit, wenn das Diagramm breiter wird (Gerät gedreht)', () => {
    const observed: (() => void)[] = [];
    const watched: Element[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observed.push(callback);
        }
        observe(element: Element) {
          watched.push(element);
        }
        disconnect() {
          watched.length = 0;
        }
      },
    );
    const { container } = renderChart();
    tap(plotOf(container), 340);
    expect((callout() as HTMLElement).style.left).toBe('230px');
    expect(watched).toContain(plotOf(container));
    // Quer ist das Diagramm 700 px breit: Mitte der letzten Säule 650 px, am Rand 580 px.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(700);
    act(() => {
      for (const callback of observed) callback();
    });
    expect((callout() as HTMLElement).style.left).toBe('580px');
    vi.unstubAllGlobals();
  });

  it('mit der Maus zeigt sie den Wert beim Darüberfahren wie bisher', () => {
    const { container } = renderChart();
    const plot = plotOf(container);
    pointer('pointerMove', plot, 270, { pointerType: 'mouse' });
    expect(callout()?.textContent).toBe('Sa 06.01.: 18 min');
    // Ein Klick wählt nichts aus.
    pointer('pointerDown', plot, 270, { pointerType: 'mouse' });
    pointer('pointerUp', plot, 270, { pointerType: 'mouse' });
    pointer('pointerLeave', plot, 400, { pointerType: 'mouse' });
    expect(callout()).toBeNull();
  });

  it('neue Daten ohne die gewählte Säule zeigen nichts', () => {
    const { container, rerender } = renderChart();
    tap(plotOf(container), 120);
    rerender(
      <div>
        <h2>Woche</h2>
        <BarChart
          data={DATA.map((d) => ({ ...d, key: `neu-${d.key}` }))}
          caption="Letzte 7 Tage"
          labelHeader="Tag"
          valueHeader="Übungszeit"
        />
      </div>,
    );
    expect(callout()).toBeNull();
  });
});
