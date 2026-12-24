import { Search } from 'lucide-react';
import { useEffect, ViewTransition, type ReactNode } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { PageFigure } from '../figures/PageFigure';
import type { Area } from '../figures/page-figures';
import { cx } from '../cx';
import { windowTitle } from './window-title';

export const PAGE_TITLE_ID = 'page-title';

const TITLE_CLASS =
  'text-[2rem] leading-[1.1] font-bold tracking-[-0.025em] outline-none sm:text-[2.5rem]';

export interface PageHeaderProps {
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
  /**
   * Suchknopf rechts neben dem Titel, nur ohne Seitenleiste (Handy, Tablet). Auf den
   * Hauptseiten, damit die Suche auf dem Handy immer einen Tipp entfernt ist.
   */
  search?: boolean;
  /** Großes Zeichen des Hauptbereichs hinter dem Kopf (nur auf den Hauptseiten). */
  figure?: Area;
  /**
   * Name für einen gemeinsamen Seitenwechsel: Steht derselbe Name auf der vorigen Seite (etwa
   * am Kurstitel in der Liste), fliegt die Überschrift von dort an ihren Platz.
   */
  titleTransition?: string;
}

/**
 * Kopf jeder Seite. Die Überschrift bekommt nach einem Seitenwechsel den Fokus,
 * damit Screenreader den neuen Inhalt ansagen. Setzt außerdem den Fenstertitel.
 */
export function PageHeader({
  title,
  intro,
  actions,
  search = false,
  figure,
  titleTransition,
}: PageHeaderProps) {
  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  return (
    <header
      className={cx(
        'relative isolate mb-8 flex justify-between gap-4 sm:mb-10',
        search ? 'items-start' : 'flex-wrap items-end',
      )}
    >
      {figure ? (
        <PageFigure
          area={figure}
          className="absolute -top-10 -right-14 -z-10 size-56 [mask-image:linear-gradient(205deg,black_38%,transparent_78%)] text-sand/30 sm:-top-16 sm:-right-20 sm:size-80 lg:-right-8"
        />
      ) : null}
      <div className="max-w-2xl min-w-0">
        {titleTransition ? (
          <ViewTransition name={titleTransition} share="morph" default="none">
            <h1 id={PAGE_TITLE_ID} tabIndex={-1} className={cx(TITLE_CLASS, 'w-fit')}>
              {title}
            </h1>
          </ViewTransition>
        ) : (
          <h1 id={PAGE_TITLE_ID} tabIndex={-1} className={TITLE_CLASS}>
            {title}
          </h1>
        )}
        {intro ? <p className="mt-3 max-w-[60ch] text-muted">{intro}</p> : null}
      </div>
      {actions ? (
        // Höchstens so breit wie die Zeile: Passen die Knöpfe nicht nebeneinander, brechen sie um.
        <div className="flex max-w-full shrink-0 flex-wrap gap-2">{actions}</div>
      ) : null}
      {search ? (
        <Link
          to="/suche"
          aria-label={t('nav.search')}
          className="-me-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-fg lg:hidden"
        >
          <Search aria-hidden="true" className="size-6" />
        </Link>
      ) : null}
    </header>
  );
}
