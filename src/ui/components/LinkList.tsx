import { ChevronRight, type LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link, type To } from 'react-router';
import { cx } from '../cx';

export interface LinkRowProps {
  to: To;
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  /** Kurzer Zusatz rechts, z. B. „2 fällig“. */
  meta?: ReactNode;
  /** Eigener Vorlesename, nur wenn Titel und Beschreibung nicht reichen. */
  ariaLabel?: string;
  /** Lange Beschreibungen auf zwei Zeilen kürzen (z. B. in Suchergebnissen). */
  clamp?: boolean;
}

/**
 * Eine Zeile einer Linkliste: Symbol, Titel, eine Zeile Beschreibung, Pfeil. Die ganze Zeile
 * ist der Link (große Trefferfläche auf dem Handy).
 */
export function LinkRow({
  to,
  icon: Icon,
  title,
  description,
  meta,
  ariaLabel,
  clamp = false,
}: LinkRowProps) {
  return (
    <li>
      <Link
        to={to}
        aria-label={ariaLabel}
        className="group flex min-h-16 items-center gap-4 px-4 py-3 transition-colors duration-150 hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:-outline-offset-2 sm:px-5"
      >
        {Icon ? (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent"
          >
            <Icon className="size-5" />
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          {description ? (
            <span className={cx('mt-0.5 text-sm text-muted', clamp ? 'line-clamp-2' : 'block')}>
              {description}
            </span>
          ) : null}
        </span>
        {meta ? <span className="shrink-0 text-sm text-muted tabular-nums">{meta}</span> : null}
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </li>
  );
}

/** Zeilen untereinander in einem Kasten, getrennt durch feine Linien. */
export function LinkList({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ul
      aria-label={label}
      className={cx(
        'divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card',
        className,
      )}
    >
      {children}
    </ul>
  );
}

/** Abschnitt mit Überschrift und einem Satz Erklärung, darunter z. B. eine Linkliste. */
export function ListSection({
  title,
  description,
  id,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cx('flex scroll-mt-6 flex-col gap-3', className)}
    >
      <div className="px-1">
        <h2 id={headingId} className="text-lg leading-snug font-semibold">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
