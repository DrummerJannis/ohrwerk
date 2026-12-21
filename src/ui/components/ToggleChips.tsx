import { Check } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cx } from '../cx';

export interface ToggleChipOption<T extends string | number> {
  value: T;
  label: string;
}

export interface ToggleChipsProps<T extends string | number> {
  label: string;
  description?: ReactNode;
  options: readonly ToggleChipOption<T>[];
  selected: readonly T[];
  onChange: (selected: T[]) => void;
  /** Zusätzliche Knöpfe neben der Beschriftung, z. B. Voreinstellungen. */
  actions?: ReactNode;
  className?: string;
}

/** Mehrfachauswahl als Chips (Umschaltknöpfe mit aria-pressed). Reihenfolge wie in `options`. */
export function ToggleChips<T extends string | number>({
  label,
  description,
  options,
  selected,
  onChange,
  actions,
  className,
}: ToggleChipsProps<T>) {
  const labelId = useId();
  const toggle = (value: T) => {
    const next = selected.includes(value)
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    onChange(options.map((o) => o.value).filter((v) => next.includes(v)));
  };

  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div id={labelId} className="text-sm font-medium">
          {label}
        </div>
        {actions ? <div className="flex flex-wrap gap-1">{actions}</div> : null}
      </div>
      {description ? <p className="mb-2 text-sm text-muted">{description}</p> : null}
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = selected.includes(option.value);
          return (
            <button
              key={String(option.value)}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(option.value)}
              className={cx(
                'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors duration-150',
                on
                  ? 'border-accent/60 bg-accent-soft text-accent'
                  : 'border-border bg-transparent text-fg hover:bg-surface-2',
              )}
            >
              {on ? <Check aria-hidden="true" className="size-4" /> : null}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
