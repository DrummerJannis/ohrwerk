import { Shield } from 'lucide-react';
import type { CSSProperties } from 'react';
import { t } from '@/content/i18n';
import { weekdayOf, type WeekDay } from '@/learning/streak';
import { VisuallyHidden } from '@/ui/components';
import { cx } from '@/ui/cx';
import { keyMode } from '@/ui/figures/chladni';
import { NodalFigure } from '@/ui/figures/NodalFigure';

export interface WeekPlatesProps {
  week: readonly WeekDay[];
  size?: 'sm' | 'lg';
  /** Dieser Tag ist gerade dazugekommen: Seine Figur zeichnet sich einmal in den Sand. */
  fresh?: string;
  /** Verzögerung der frischen Figur (ms), damit sie nach dem Zähler kommt. */
  freshDelay?: number;
  className?: string;
}

/**
 * Die letzten sieben Tage als kleine Platten (D-133/D-134): An jedem Lerntag liegt die Figur
 * dieses Tages im Sand, heute trägt die Platte einen Messingring, und einen Tag, den ein
 * Pausentag gehalten hat, markiert ein Schild.
 */
export function WeekPlates({
  week,
  size = 'sm',
  fresh,
  freshDelay = 0,
  className,
}: WeekPlatesProps) {
  const names = t('start.weekdays').split(',');
  const count = week.filter((d) => d.active).length;
  const saved = week.filter((d) => d.protected).length;
  const large = size === 'lg';
  return (
    <div className={className}>
      <VisuallyHidden>
        {t('start.weekSummary', { count })}
        {saved > 0 ? `. ${t('start.weekSummaryProtected', { count: saved })}` : ''}
      </VisuallyHidden>
      <ol aria-hidden="true" className={cx('grid grid-cols-7', large ? 'gap-2.5' : 'gap-1.5')}>
        {week.map((d) => (
          <li key={d.day} className="flex min-w-0 flex-col items-center gap-1.5">
            <span
              className={cx(
                'flex aspect-square w-full items-center justify-center rounded-full bg-plate shadow-[inset_0_0_0_1px_var(--plate-edge)]',
                large ? 'max-w-11' : 'max-w-7',
                d.isToday && 'outline-2 outline-offset-2 outline-accent',
              )}
            >
              {d.active ? (
                d.day === fresh ? (
                  <NodalFigure
                    mode={keyMode(`tag-${d.day}`)}
                    trace
                    traceWidth={large ? 3.2 : 2.4}
                    className="size-full p-px text-sand"
                    style={{ '--trace-delay': `${String(freshDelay)}ms` } as CSSProperties}
                  />
                ) : (
                  <NodalFigure
                    mode={keyMode(`tag-${d.day}`)}
                    className="size-full p-px text-sand"
                  />
                )
              ) : d.protected ? (
                <Shield
                  className={cx('text-muted', large ? 'size-5' : 'size-3.5')}
                  strokeWidth={2.25}
                />
              ) : null}
            </span>
            <span
              className={cx(
                'leading-none',
                large ? 'text-xs' : 'text-[0.625rem]',
                d.isToday ? 'font-bold text-fg' : 'text-muted',
              )}
            >
              {names[weekdayOf(d.day)]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
