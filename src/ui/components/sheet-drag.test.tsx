import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { rubberBand, SHEET_QUERY, shouldDismiss } from './sheet-drag';

describe('rubberBand', () => {
  it('gibt nach, aber immer zögerlicher und nie über die Höhe hinaus', () => {
    expect(rubberBand(0, 400)).toBe(0);
    expect(rubberBand(-10, 400)).toBe(0);
    const near = rubberBand(40, 400);
    const far = rubberBand(400, 400);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(40);
    expect(far / 400).toBeLessThan(near / 40);
    expect(rubberBand(1e6, 400)).toBeLessThan(400);
  });
});

describe('shouldDismiss', () => {
  it('weit genug gezogen oder kräftig geschnippt geht das Blatt', () => {
    expect(shouldDismiss(200, 400, 0)).toBe(true);
    expect(shouldDismiss(40, 400, 0.9)).toBe(true);
    // Mit mäßigem Schwung zählt, wo es zur Ruhe käme.
    expect(shouldDismiss(120, 400, 0.4)).toBe(true);
  });

  it('kurz gezogen, nach oben geschoben oder zurückgeholt bleibt es', () => {
    expect(shouldDismiss(60, 400, 0)).toBe(false);
    expect(shouldDismiss(8, 400, 2)).toBe(false);
    expect(shouldDismiss(-30, 400, 0)).toBe(false);
    expect(shouldDismiss(250, 400, -0.6)).toBe(false);
  });
});

function touch(type: string, target: Element, y: number) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = type === 'touchend' ? [] : [{ clientX: 100, clientY: y }];
  Object.assign(event, { touches });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

describe('Dialog als Blatt am Handy', () => {
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query === SHEET_QUERY,
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );
    vi.spyOn(HTMLDialogElement.prototype, 'getBoundingClientRect').mockReturnValue({
      height: 400,
    } as DOMRect);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('am Titel weit nach unten gezogen schließt es', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Tastenkürzel">
        <p>Inhalt</p>
      </Dialog>,
    );
    const title = screen.getByRole('heading', { name: 'Tastenkürzel' });
    const dialog = title.closest('dialog');
    touch('touchstart', title, 100);
    const move = touch('touchmove', title, 130);
    expect(move.defaultPrevented).toBe(true);
    expect(Number.parseFloat(dialog?.style.translate.split(' ')[1] ?? '')).toBe(30);
    touch('touchmove', title, 320);
    touch('touchend', title, 320);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('kurz gezogen federt es zurück, nach oben nur mit Widerstand', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Tastenkürzel">
        <p>Inhalt</p>
      </Dialog>,
    );
    const title = screen.getByRole('heading', { name: 'Tastenkürzel' });
    const dialog = title.closest('dialog');
    touch('touchstart', title, 300);
    touch('touchmove', title, 200);
    const lifted = Number.parseFloat(dialog?.style.translate.split(' ')[1] ?? '0');
    expect(lifted).toBeLessThan(0);
    expect(lifted).toBeGreaterThan(-100);
    touch('touchend', title, 200);
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog?.style.translate).toBe('');
  });

  it('im Inhalt zieht nur der Weg nach unten das Blatt, nach oben scrollt er', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Tastenkürzel">
        <p>Inhalt</p>
      </Dialog>,
    );
    const body = screen.getByText('Inhalt');
    touch('touchstart', body, 300);
    expect(touch('touchmove', body, 250).defaultPrevented).toBe(false);
    touch('touchend', body, 250);
    touch('touchstart', body, 100);
    expect(touch('touchmove', body, 160).defaultPrevented).toBe(true);
  });

  it('federt mit Bewegung zurück, bei reduzierter Bewegung sofort', () => {
    const animate = vi.fn(() => ({ cancel: () => undefined }) as unknown as Animation);
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true });
    try {
      render(
        <Dialog open onClose={() => undefined} title="Tastenkürzel">
          <p>Inhalt</p>
        </Dialog>,
      );
      const title = screen.getByRole('heading', { name: 'Tastenkürzel' });
      const lift = () => {
        touch('touchstart', title, 300);
        touch('touchmove', title, 200);
        touch('touchend', title, 200);
      };
      lift();
      expect(animate).toHaveBeenCalledTimes(1);
      document.documentElement.dataset.motion = 'reduced';
      lift();
      expect(animate).toHaveBeenCalledTimes(1);
      expect(title.closest('dialog')?.style.translate).toBe('');
    } finally {
      delete document.documentElement.dataset.motion;
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });

  it('ohne Web Animations schließt es sofort', () => {
    const { rerender } = render(
      <Dialog open onClose={() => undefined} title="Tastenkürzel">
        <p>Inhalt</p>
      </Dialog>,
    );
    const dialog = screen.getByRole('heading', { name: 'Tastenkürzel' }).closest('dialog');
    expect(dialog?.open).toBe(true);
    rerender(
      <Dialog open={false} onClose={() => undefined} title="Tastenkürzel">
        <p>Inhalt</p>
      </Dialog>,
    );
    expect(dialog?.open).toBe(false);
  });
});
