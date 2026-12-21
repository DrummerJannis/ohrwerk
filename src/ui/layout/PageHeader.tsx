import { Search } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { windowTitle } from './window-title';

export const PAGE_TITLE_ID = 'page-title';

export interface PageHeaderProps {
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
  /**
   * Suchknopf rechts neben dem Titel, nur ohne Seitenleiste (Handy, Tablet). Auf den
   * Hauptseiten, damit die Suche auf dem Handy immer einen Tipp entfernt ist.
   */
  search?: boolean;
}

/**
 * Kopf jeder Seite. Die Überschrift bekommt nach einem Seitenwechsel den Fokus,
 * damit Screenreader den neuen Inhalt ansagen. Setzt außerdem den Fenstertitel.
 */
export function PageHeader({ title, intro, actions, search = false }: PageHeaderProps) {
  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  return (
    <header
      className={cx(
        'mb-8 flex justify-between gap-4 sm:mb-10',
        search ? 'items-start' : 'flex-wrap items-end',
      )}
    >
      <div className="max-w-2xl min-w-0">
        <h1
          id={PAGE_TITLE_ID}
          tabIndex={-1}
          className="text-[2rem] leading-[1.1] font-bold tracking-[-0.025em] outline-none sm:text-[2.5rem]"
        >
          {title}
        </h1>
        {intro ? <p className="mt-3 max-w-[60ch] text-muted">{intro}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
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
