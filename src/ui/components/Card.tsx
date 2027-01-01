import { useId, type ReactNode } from 'react';
import { cx } from '../cx';

export interface CardProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Überschriftenebene des Titels, Standard h2. */
  headingLevel?: 2 | 3;
  actions?: ReactNode;
  /** „open“: ohne Fläche, nur eine Haarlinie darüber – für Abschnitte im Lesefluss. */
  variant?: 'boxed' | 'open';
  className?: string;
  children?: ReactNode;
}

export function Card({
  title,
  description,
  headingLevel = 2,
  actions,
  variant = 'boxed',
  className,
  children,
}: CardProps) {
  const id = useId();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section
      aria-labelledby={title ? id : undefined}
      className={cx(
        variant === 'open'
          ? 'border-t-[0.5px] border-[var(--separator)] pt-6'
          : 'rounded-card bg-surface sand p-4 sm:p-5',
        className,
      )}
    >
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1 basis-48">
            {title ? (
              <Heading
                id={id}
                className={cx(
                  'leading-snug hyphenate',
                  variant === 'open'
                    ? 'text-xl font-bold tracking-[-0.01em]'
                    : 'text-lg font-semibold',
                )}
              >
                {title}
              </Heading>
            ) : null}
            {description ? (
              <p className="mt-1 text-sm hyphenate text-muted">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
