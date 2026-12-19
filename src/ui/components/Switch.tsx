import { useId, type ReactNode } from 'react';
import { cx } from '../cx';

export interface SwitchProps {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** Ein/Aus-Schalter mit Beschriftung (ARIA-Rolle „switch“). Die ganze Zeile ist klickbar. */
export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  className,
}: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();
  return (
    <div className={cx('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <label id={labelId} htmlFor={`${labelId}-switch`} className="block font-medium hyphenate">
          {label}
        </label>
        {description ? (
          <div id={descriptionId} className="mt-0.5 text-sm text-muted">
            {description}
          </div>
        ) : null}
      </div>
      <button
        id={`${labelId}-switch`}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45',
          checked ? 'border-accent bg-accent' : 'border-border-strong bg-surface-3',
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            'inline-block size-5 rounded-full shadow transition-transform duration-150',
            checked ? 'translate-x-[1.4rem] bg-accent-fg' : 'translate-x-1 bg-fg',
          )}
        />
      </button>
    </div>
  );
}
