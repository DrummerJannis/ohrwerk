import { createElement } from 'react';
import { cx } from '@/ui/cx';
import { courseIcon } from './course-icons';

export interface CourseBadgeProps {
  courseId: string;
  /** Anteil abgeschlossener Einheiten, 0–1. */
  ratio: number;
  done?: boolean;
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * Kurssymbol im Fortschrittsring. Rein visuell (aria-hidden): Der Fortschritt steht immer
 * zusätzlich als Text daneben.
 */
export function CourseBadge({
  courseId,
  ratio,
  done = false,
  size = 'md',
  className,
}: CourseBadgeProps) {
  const clamped = Math.min(1, Math.max(0, ratio));
  // Schon eine abgeschlossene Einheit soll im Ring sichtbar sein, auch bei langen Kursen.
  const shown = clamped === 0 ? 0 : Math.max(0.04, clamped);
  const r = 21;
  const length = 2 * Math.PI * r;
  return (
    <span
      aria-hidden="true"
      className={cx(
        'relative inline-flex shrink-0 items-center justify-center',
        size === 'lg' ? 'size-16' : 'size-12',
        className,
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="3.5" className="stroke-surface-3" />
        {shown > 0 ? (
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${String(shown * length)} ${String(length)}`}
            className={cx(
              'transition-[stroke-dasharray] duration-500 ease-out',
              done ? 'stroke-success' : 'stroke-accent',
            )}
          />
        ) : null}
      </svg>
      <span
        className={cx(
          'flex items-center justify-center rounded-full',
          size === 'lg' ? 'size-11' : 'size-8',
          done
            ? 'bg-success-soft text-success'
            : 'bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)]',
        )}
      >
        {createElement(courseIcon(courseId), {
          className: size === 'lg' ? 'size-6' : 'size-[1.125rem]',
        })}
      </span>
    </span>
  );
}
