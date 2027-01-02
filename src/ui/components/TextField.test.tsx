import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TextField, type TextFieldProps } from './TextField';

function Field(props: Omit<TextFieldProps, 'value' | 'onChange'>) {
  const [value, setValue] = useState('');
  return <TextField {...props} value={value} onChange={setValue} />;
}

describe('Return-Taste im Textfeld wie am iPhone (D-186)', () => {
  it('heißt „Fertig“ und schließt außerhalb eines Formulars die Tastatur; keine Vorschläge zum Ausfüllen', async () => {
    // Bedienung mit dem Finger, wie am iPhone.
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query === '(pointer: coarse)', media: query }) as MediaQueryList,
    );
    const user = userEvent.setup();
    render(<Field label="Name" />);
    const field = screen.getByRole('textbox', { name: 'Name' });
    expect(field).toHaveAttribute('enterkeyhint', 'done');
    expect(field).toHaveAttribute('autocomplete', 'off');
    await user.click(field);
    await user.keyboard('Quinten{Enter}');
    expect(field).toHaveValue('Quinten');
    expect(field).not.toHaveFocus();
  });

  it('bleibt am Mac nach Return im Fokus: Dort geht keine Tastatur zu', async () => {
    const user = userEvent.setup();
    render(<Field label="Name" />);
    const field = screen.getByRole('textbox', { name: 'Name' });
    await user.click(field);
    await user.keyboard('Quinten{Enter}');
    expect(field).toHaveFocus();
  });

  it('„Weiter“ springt ins nächste Feld, „Fertig“ im letzten schickt das Formular ab', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Lied" enterKeyHint="next" />
        <Field label="Notiz" />
        <button type="submit" hidden />
      </form>,
    );
    const song = screen.getByRole('textbox', { name: 'Lied' });
    const note = screen.getByRole('textbox', { name: 'Notiz' });
    expect(song).toHaveAttribute('enterkeyhint', 'next');
    await user.click(song);
    await user.keyboard('Alle meine Entchen{Enter}');
    expect(note).toHaveFocus();
    expect(submit).not.toHaveBeenCalled();
    await user.keyboard('Quarte aufwärts{Enter}');
    expect(submit).toHaveBeenCalledOnce();
  });

  it('eigene Angaben gehen vor, und ein eigener Tastendruck-Empfänger hört mit', async () => {
    const user = userEvent.setup();
    const keys: string[] = [];
    render(
      <Field
        label="Ort"
        enterKeyHint="go"
        autoComplete="address-level2"
        onKeyDown={(event) => keys.push(event.key)}
      />,
    );
    const field = screen.getByRole('textbox', { name: 'Ort' });
    expect(field).toHaveAttribute('enterkeyhint', 'go');
    expect(field).toHaveAttribute('autocomplete', 'address-level2');
    await user.click(field);
    await user.keyboard('a{Enter}');
    expect(keys).toEqual(['a', 'Enter']);
  });
});
