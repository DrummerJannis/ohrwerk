import { useId } from 'react';
import { cx } from '../cx';

export interface SliderProps {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Anzeige und Screenreader-Text des Werts, z. B. „120 %“. */
  formatValue?: (value: number) => string;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  label,
  description,
  value,
  min,
  max,
  step,
  onChange,
  formatValue = String,
  disabled = false,
  className,
}: SliderProps) {
  const id = useId();
  const text = formatValue(value);
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="tabular text-sm whitespace-nowrap text-muted">
          {text}
        </output>
      </div>
      {description ? <p className="-mt-1 mb-2 text-sm text-muted">{description}</p> : null}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        className={cx(
          'h-11 w-full cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-45',
        )}
      />
    </div>
  );
}
