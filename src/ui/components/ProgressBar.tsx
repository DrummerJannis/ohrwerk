import { cx } from '../cx';

export interface ProgressBarProps {
  /** Aktueller Wert zwischen 0 und `max`. */
  value: number;
  max?: number;
  label: string;
  /** Text für Screenreader, z. B. „7 von 20“. Standard: Prozentwert. */
  valueText?: string;
  tone?: 'accent' | 'success';
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  valueText,
  tone = 'accent',
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  const percent = Math.round(ratio * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={valueText ?? `${percent} %`}
      className={cx('h-1.5 w-full overflow-hidden rounded-full bg-surface-3', className)}
    >
      <div
        className={cx(
          'h-full rounded-full transition-[width] duration-300 ease-out',
          tone === 'accent' ? 'bg-accent' : 'bg-success',
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
