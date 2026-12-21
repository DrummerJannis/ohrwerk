import { useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../cx';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  /** Beschriftung nur für Screenreader. */
  hideLabel?: boolean;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Einzelauswahl als Segmente (ARIA-Radiogruppe mit Pfeiltasten-Bedienung). */
export function SegmentedControl<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // Grobe Breite, die alle Segmente nebeneinander brauchen (halbe rem je Zeichen plus Innenabstand).
  const fit = options.reduce((sum, o) => sum + o.label.length * 0.5 + (o.icon ? 2.75 : 1.25), 0.75);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const select = (index: number) => {
    const count = options.length;
    const next = ((index % count) + count) % count;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        select(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        select(index - 1);
        break;
      case 'Home':
        select(0);
        break;
      case 'End':
        select(options.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div className={className}>
      <div id={labelId} className={cx('mb-2 text-sm font-medium', hideLabel && 'sr-only')}>
        {label}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex w-full flex-wrap gap-1 rounded-[1.375rem] bg-surface-2 p-1 shadow-[inset_0_0_0_1px_var(--border)]"
        style={{ '--seg-fit': `${String(fit)}rem` } as CSSProperties}
      >
        {options.map((option, index) => {
          const checked = index === selectedIndex;
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cx(
                'inline-flex min-h-10 seg-option items-center justify-center gap-2 rounded-full px-2.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150',
                checked
                  ? 'bg-accent text-accent-fg shadow-[inset_0_1px_0_oklch(1_0_0/0.3)]'
                  : 'text-muted hover:text-fg',
              )}
            >
              {option.icon ? (
                <span aria-hidden="true" className="[&>svg]:size-4">
                  {option.icon}
                </span>
              ) : null}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
