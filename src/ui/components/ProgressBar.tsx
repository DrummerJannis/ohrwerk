import { cx } from '../cx';

export interface ProgressBarProps {
  /** Aktueller Wert zwischen 0 und `max`. */
  value: number;
  max?: number;
  label: string;
  /** Text für Screenreader, z. B. „7 von 20“. Standard: Prozentwert. */
  valueText?: string;
  tone?: 'accent' | 'success';
  /** „lg“: dicker Balken (Lektionskopf), der beim Wachsen federt. */
  size?: 'md' | 'lg';
  /**
   * Serie (D-134): Der Balken glänzt, und bei jedem neuen Wert läuft einmal ein Lichtstreif
   * hindurch. Bei reduzierter Bewegung bleibt nur der Glanz.
   */
  glow?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  valueText,
  tone = 'accent',
  size = 'md',
  glow = false,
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
      className={cx(
        'w-full overflow-hidden rounded-full bg-surface-3',
        size === 'lg' ? 'h-2.5' : 'h-1.5',
        className,
      )}
    >
      <div
        className={cx(
          'relative h-full overflow-hidden rounded-full',
          size === 'lg'
            ? 'transition-[width] duration-500 ease-[cubic-bezier(0.22,1.25,0.36,1)]'
            : 'transition-[width] duration-300 ease-out',
          tone === 'accent' ? 'bg-accent' : 'bg-success',
          glow && 'bg-accent-hover shadow-[inset_0_1px_0_oklch(1_0_0/0.45)]',
        )}
        style={{ width: `${percent}%` }}
      >
        {glow && percent > 0 ? (
          <span
            key={value}
            aria-hidden="true"
            className="progress-shine absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,oklch(1_0_0/0.6),transparent)]"
          />
        ) : null}
      </div>
    </div>
  );
}
