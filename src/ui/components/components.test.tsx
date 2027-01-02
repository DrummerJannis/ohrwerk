import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/state/settings-store';
import { isEditableTarget } from '../hooks/useHotkey';
import { Figures } from './Figures';
import { KeepNumber } from './KeepNumber';
import { ProgressBar } from './ProgressBar';
import { SegmentedControl } from './SegmentedControl';
import { Switch } from './Switch';
import { Tabs } from './Tabs';
import { toast, useToasts } from './toast-store';

const OPTIONS = [
  { value: 'a', label: 'Eins' },
  { value: 'b', label: 'Zwei' },
  { value: 'c', label: 'Drei' },
] as const;

function SegmentedHarness() {
  const [value, setValue] = useState<'a' | 'b' | 'c'>('a');
  return <SegmentedControl label="Auswahl" options={OPTIONS} value={value} onChange={setValue} />;
}

function TabsHarness() {
  const [value, setValue] = useState<'a' | 'b' | 'c'>('a');
  return (
    <Tabs label="Ansicht" options={OPTIONS} value={value} onChange={setValue}>
      <p>Inhalt {value}</p>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('verbindet Reiter und Inhalt und wechselt mit Pfeiltasten', async () => {
    const user = userEvent.setup();
    render(<TabsHarness />);
    expect(screen.getByRole('tablist', { name: 'Ansicht' })).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(screen.getByRole('tabpanel', { name: 'Eins' })).toHaveTextContent('Inhalt a');
    await user.click(screen.getByRole('tab', { name: 'Eins' }));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Drei' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Drei' })).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'Drei' })).toHaveTextContent('Inhalt c');
    await user.keyboard('{Home}');
    expect(screen.getByRole('tabpanel', { name: 'Eins' })).toBeInTheDocument();
  });
});

describe('SegmentedControl', () => {
  it('ist eine Radiogruppe mit genau einem Tab-Stopp', () => {
    render(<SegmentedHarness />);
    expect(screen.getByRole('radiogroup', { name: 'Auswahl' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    expect(screen.getByRole('radio', { name: 'Eins' })).toBeChecked();
  });

  it('wechselt mit Pfeiltasten, Home und End (mit Umlauf)', async () => {
    const user = userEvent.setup();
    render(<SegmentedHarness />);
    await user.click(screen.getByRole('radio', { name: 'Eins' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Zwei' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Zwei' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Drei' })).toBeChecked();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Eins' })).toBeChecked();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Drei' })).toBeChecked();
    await user.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: 'Eins' })).toBeChecked();
  });
});

describe('Switch', () => {
  it('meldet den neuen Zustand und ist beschriftet', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Switch label="Ton an" description="Beschreibung" checked={false} onChange={onChange} />,
    );
    const sw = screen.getByRole('switch', { name: 'Ton an' });
    expect(sw).not.toBeChecked();
    expect(sw).toHaveAccessibleDescription('Beschreibung');
    await user.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
    // Auch die Beschriftung schaltet um, wie bisher.
    await user.click(screen.getByText('Ton an'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('ist ein echtes Kontrollkästchen, das Safari als tickenden Schalter zeigt (D-182)', () => {
    useSettings.setState({ haptics: true });
    const { rerender } = render(<Switch label="Ton an" checked onChange={() => undefined} />);
    const sw = screen.getByRole('switch', { name: 'Ton an' });
    expect(sw).toBeChecked();
    expect(sw.tagName).toBe('INPUT');
    expect(sw).toHaveAttribute('switch');
    // Ohne Vibration ein stilles Kästchen.
    act(() => {
      useSettings.setState({ haptics: false });
    });
    rerender(<Switch label="Ton an" checked onChange={() => undefined} />);
    expect(sw).not.toHaveAttribute('switch');
    useSettings.setState({ haptics: true });
  });
});

describe('KeepNumber (D-151)', () => {
  it('hängt die Nummer mit normalem Leerzeichen in einem Stück an, das nicht umbricht', () => {
    const { container } = render(
      <p>
        <KeepNumber>{'Akkorde\u00a0· Kennenlernen\u00a02'}</KeepNumber>
      </p>,
    );
    const p = container.querySelector('p');
    // Das Wort davor steht frei (trennbar), die Nummer mit Leerzeichen im festen Stück.
    expect(p?.textContent).toBe('Akkorde\u00a0· Kennenlernen 2');
    const glued = container.querySelector('span.whitespace-nowrap');
    expect(glued?.textContent).toBe(' 2');
  });

  it('lässt Texte ohne angehängte Nummer unverändert', () => {
    const { container } = render(
      <p>
        <KeepNumber>{'12\u00a0Übungstage\u00a0· z.\u00a0B.'}</KeepNumber>
      </p>,
    );
    expect(container.querySelector('p')?.textContent).toBe('12\u00a0Übungstage\u00a0· z.\u00a0B.');
    expect(container.querySelector('span')).toBeNull();
  });
});

describe('ProgressBar', () => {
  it('rechnet in Prozent und begrenzt auf 0–100', () => {
    const { rerender } = render(<ProgressBar value={7} max={20} label="Fortschritt" />);
    expect(screen.getByRole('progressbar', { name: 'Fortschritt' })).toHaveAttribute(
      'aria-valuenow',
      '35',
    );
    rerender(<ProgressBar value={30} max={20} label="Fortschritt" valueText="fertig" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveAttribute('aria-valuetext', 'fertig');
    rerender(<ProgressBar value={5} max={0} label="Fortschritt" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
});

describe('Figures', () => {
  it('Ziffern gleich breit, Komma, Punkt und Doppelpunkt bleiben schmal (D-138)', () => {
    const { container } = render(<Figures>{'noch 4:05 · 1,9 s'}</Figures>);
    const root = container.firstElementChild;
    expect(root?.className).toBe('tabular-nums');
    expect(root?.textContent).toBe('noch 4:05 · 1,9 s');
    const narrow = [...(root?.querySelectorAll('.normal-nums') ?? [])].map((n) => n.textContent);
    expect(narrow).toEqual([':', ',']);
  });

  it('Text ohne Satzzeichen bleibt ein einzelner Knoten', () => {
    const { container } = render(<Figures className="text-sm">{'42 %'}</Figures>);
    expect(container.innerHTML).toBe('<span class="tabular-nums text-sm">42 %</span>');
  });
});

describe('Toasts', () => {
  it('begrenzt die Anzahl und lässt sich schließen', () => {
    for (let i = 1; i <= 5; i++) toast(`Hinweis ${i}`);
    const { toasts, dismiss } = useToasts.getState();
    expect(toasts.map((t) => t.message)).toEqual(['Hinweis 3', 'Hinweis 4', 'Hinweis 5']);
    dismiss(toasts[0]!.id);
    expect(useToasts.getState().toasts).toHaveLength(2);
  });
});

describe('isEditableTarget', () => {
  it('erkennt Textfelder, aber nicht Schalter und Regler', () => {
    const text = document.createElement('input');
    const range = document.createElement('input');
    range.type = 'range';
    const button = document.createElement('button');
    const area = document.createElement('textarea');
    expect(isEditableTarget(text)).toBe(true);
    expect(isEditableTarget(area)).toBe(true);
    expect(isEditableTarget(range)).toBe(false);
    expect(isEditableTarget(button)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
