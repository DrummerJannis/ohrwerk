import { useId, type ReactNode } from 'react';
import { cx } from '../cx';
import { fitEm } from '../text-fit';

export interface SwitchProps {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Ein/Aus-Schalter mit Beschriftung (ARIA-Rolle „switch“). Beschriftung und Schalter stehen in einer
 * Zeile, die Beschreibung darunter über die ganze Breite. Passt das längste Wort der Beschriftung
 * nicht neben den Schalter (kleines Handy mit großer Schrift), rückt der Schalter unter die
 * Beschriftung, wie am iPhone bei sehr großer Schrift. Vorher blieb neben ihm eine Spalte von
 * Handbreite, und „Bewegung“ brach als „Bewegun-g“ um.
 */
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
    <div className={cx('flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5', className)}>
      <label
        id={labelId}
        htmlFor={`${labelId}-switch`}
        className="min-w-0 grow font-medium hyphenate"
        style={{ flexBasis: `${fitEm(label, { weight: 'medium' }).toFixed(2)}em` }}
      >
        {label}
      </label>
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
          'relative inline-flex h-[1.9375rem] w-[3.1875rem] shrink-0 items-center rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45',
          checked ? 'border-accent bg-accent' : 'border-border-strong bg-surface-2',
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            'inline-block size-[1.6875rem] rounded-full shadow-[0_2px_4px_oklch(0_0_0/0.25)] transition-transform duration-200',
            checked ? 'translate-x-[1.3125rem] bg-accent-fg' : 'translate-x-[0.0625rem] bg-fg',
          )}
        />
      </button>
      {description ? (
        <div id={descriptionId} className="-mt-1 basis-full text-sm text-muted">
          {description}
        </div>
      ) : null}
    </div>
  );
}
