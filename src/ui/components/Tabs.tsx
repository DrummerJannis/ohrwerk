import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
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
  // Passt die Leiste nicht ganz (schmales Handy, große Schrift), scrollt sie; der gewählte
  // Reiter wird dann sichtbar gehalten – auch beim Öffnen über einen Link wie ?ansicht=karten.
  useEffect(() => {
    const tab = refs.current[selectedIndex];
    const list = tab?.parentElement;
    if (!tab || !list || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
  }, [selectedIndex]);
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
        className="relative flex w-full gap-0.5 overflow-x-auto border-b border-border sm:gap-1"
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
                '-mb-px inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-b-2 px-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:-outline-offset-2 sm:px-3',
                selected
                  ? 'border-accent text-fg'
                  : 'border-transparent text-muted hover:border-border-strong hover:text-fg',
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
