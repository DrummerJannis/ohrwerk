import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { cx } from '../cx';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  /** Überschrift einer Gruppe (`optgroup`); aufeinanderfolgende Optionen derselben Gruppe. */
  group?: string;
}

export interface SelectProps<T extends string> {
  label: string;
  hideLabel?: boolean;
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

interface OptionRun<T extends string> {
  group: string | undefined;
  options: SelectOption<T>[];
}

/** Aufeinanderfolgende Optionen derselben Gruppe zusammenfassen. */
function runs<T extends string>(options: readonly SelectOption<T>[]): OptionRun<T>[] {
  const result: OptionRun<T>[] = [];
  for (const option of options) {
    const last = result.at(-1);
    if (last && last.group === option.group) last.options.push(option);
    else result.push({ group: option.group, options: [option] });
  }
  return result;
}

/** Native Auswahlliste: auf dem iPhone öffnet sich der System-Picker. */
export function Select<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  disabled = false,
  className,
}: SelectProps<T>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={cx('mb-2 block text-sm font-medium', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const next = options.find((o) => o.value === e.currentTarget.value);
            if (next) onChange(next.value);
          }}
          className="min-h-11 w-full appearance-none rounded-control border border-border-strong bg-surface py-2 pr-10 pl-3 text-fg disabled:opacity-45"
        >
          {runs(options).map((run, index) => {
            const items = run.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ));
            return run.group === undefined ? (
              items
            ) : (
              <optgroup key={`${run.group}-${String(index)}`} label={run.group}>
                {items}
              </optgroup>
            );
          })}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        />
      </div>
    </div>
  );
}
