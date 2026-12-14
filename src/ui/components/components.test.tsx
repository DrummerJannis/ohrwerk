import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { isEditableTarget } from '../hooks/useHotkey';
import { ProgressBar } from './ProgressBar';
import { SegmentedControl } from './SegmentedControl';
import { Switch } from './Switch';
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
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(sw).toHaveAccessibleDescription('Beschreibung');
    await user.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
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
