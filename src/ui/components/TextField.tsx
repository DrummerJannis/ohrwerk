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

/** Einzeiliges Textfeld mit sichtbarer Beschriftung. */
export function TextField({ label, value, onChange, hint, className, ...rest }: TextFieldProps) {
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
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) => onChange(e.currentTarget.value)}
        className={cx(
          'min-h-11 w-full rounded-control border border-border-strong bg-surface-2 px-3 py-2 text-fg placeholder:text-muted',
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
