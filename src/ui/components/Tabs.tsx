import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../cx';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface TabsProps<T extends string> {
  /** Name der Reiterleiste für Screenreader. */
  label: string;
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Inhalt des gewählten Reiters. */
  children: ReactNode;
  className?: string;
}

/**
 * Reiter nach dem ARIA-Muster „Tabs“: Pfeiltasten wechseln sofort, Tab springt in den
 * Inhalt. Gerendert wird nur der Inhalt des gewählten Reiters.
 */
export function Tabs<T extends string>({
  label,
  options,
  value,
  onChange,
  children,
  className,
}: TabsProps<T>) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const tabId = (v: string) => `${base}-tab-${v}`;
  const panelId = `${base}-panel`;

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
        select(index + 1);
        break;
      case 'ArrowLeft':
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

  const current = options[selectedIndex];

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className="flex w-full gap-1 overflow-x-auto rounded-control border border-border bg-surface-2 p-1"
      >
        {options.map((option, index) => {
          const selected = index === selectedIndex;
          return (
            <button
              key={option.value}
              ref={(el) => {
                refs.current[index] = el;
              }}
              id={tabId(option.value)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cx(
                'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[calc(var(--radius-control)-0.25rem)] px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                selected
                  ? 'bg-surface text-fg shadow-card ring-1 ring-border'
                  : 'text-muted hover:text-fg',
              )}
            >
              {option.icon ? (
                <span aria-hidden="true" className="hidden sm:inline [&>svg]:size-4">
                  {option.icon}
                </span>
              ) : null}
              {option.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={current ? tabId(current.value) : undefined}
        tabIndex={0}
        className="mt-6 rounded-card focus-visible:outline-offset-4"
      >
        {children}
      </div>
    </div>
  );
}
