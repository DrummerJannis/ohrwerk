import { useId, type InputHTMLAttributes } from 'react';
import { cx } from '../cx';

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'id'
> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

/** Eingabearten, in die „Weiter“ springen kann. */
const TEXT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'number', 'password']);

/** Bedient man mit dem Finger? Dann ist die Bildschirmtastatur offen, die „Fertig“ schließt. */
function touchFirst(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

/** Das nächste Textfeld im selben Formular. */
function nextField(input: HTMLInputElement): HTMLElement | undefined {
  const fields = [...(input.form?.elements ?? [])].filter(
    (element): element is HTMLInputElement | HTMLTextAreaElement =>
      (element instanceof HTMLTextAreaElement ||
        (element instanceof HTMLInputElement && TEXT_TYPES.has(element.type))) &&
      !element.disabled,
  );
  return fields[fields.indexOf(input) + 1];
}

/**
 * Einzeiliges Textfeld mit sichtbarer Beschriftung. Die Return-Taste der Bildschirmtastatur sagt,
 * was sie tut, und tut es, wie in Apples Apps (D-186): „Fertig“ schließt die Tastatur (in einem
 * Formular schickt sie es ab), „Weiter“ springt ins nächste Feld. Namen und Titel brauchen keine
 * Vorschläge zum automatischen Ausfüllen.
 */
export function TextField({
  label,
  value,
  onChange,
  hint,
  className,
  enterKeyHint = 'done',
  autoComplete = 'off',
  onKeyDown,
  ...rest
}: TextFieldProps) {
  const id = useId();
  const hintId = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        {...rest}
        id={id}
        value={value}
        enterKeyHint={enterKeyHint}
        autoComplete={autoComplete}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onChange(e.currentTarget.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Enter' || event.nativeEvent.isComposing) {
            return;
          }
          const input = event.currentTarget;
          if (enterKeyHint === 'next') {
            const next = nextField(input);
            if (next) {
              event.preventDefault();
              next.focus();
            }
          } else if (!input.form && touchFirst()) {
            // Am Mac bleibt das Feld im Fokus: Dort gibt es keine Tastatur, die zugehen müsste.
            input.blur();
          }
        }}
        className={cx(
          'min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-fg placeholder:text-muted',
        )}
      />
      {hint ? (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
