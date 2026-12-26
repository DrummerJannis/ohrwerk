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
 * ist der Link (große Trefferfläche auf dem Handy). Wird die Zeile schmal (kleines Handy mit
 * großer Schrift; die Abfragen rechnen in rem), rückt der Zusatz unter die Beschreibung und
 * danach fällt das Symbol weg, damit der Titel nicht in eine Handbreit Spalte gequetscht wird.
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
    <li className="@container">
      <Link
        to={to}
        aria-label={ariaLabel}
        className="group flex min-h-16 items-center gap-4 rounded-control px-2 py-3 transition-colors duration-150 hover:bg-surface focus-visible:bg-surface focus-visible:-outline-offset-2 sm:px-3"
      >
        {Icon ? (
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)] @max-[15rem]:hidden"
          >
            <Icon className="size-5" />
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block font-medium hyphenate">{title}</span>
          {description ? (
            <span className={cx('mt-0.5 text-sm text-muted', clamp ? 'line-clamp-2' : 'block')}>
              {description}
            </span>
          ) : null}
          {meta ? (
            <span className="mt-1 hidden text-sm text-muted @max-[17rem]:block">{meta}</span>
          ) : null}
        </span>
        {meta ? (
          <span className="shrink-0 text-sm text-muted @max-[17rem]:hidden">{meta}</span>
        ) : null}
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </li>
  );
}

/** Zeilen untereinander, getrennt durch feine Linien (offene Liste, kein Kasten). */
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
      className={cx('divide-y divide-border border-y border-border', className)}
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
      <div>
        <h2 id={headingId} className="text-xl leading-snug font-bold tracking-tight">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
