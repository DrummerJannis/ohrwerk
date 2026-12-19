import { useEffect, type ReactNode } from 'react';
import { windowTitle } from './window-title';

export const PAGE_TITLE_ID = 'page-title';

export interface PageHeaderProps {
  title: string;
  intro?: ReactNode;
  actions?: ReactNode;
}

/**
 * Kopf jeder Seite. Die Überschrift bekommt nach einem Seitenwechsel den Fokus,
 * damit Screenreader den neuen Inhalt ansagen. Setzt außerdem den Fenstertitel.
 */
export function PageHeader({ title, intro, actions }: PageHeaderProps) {
  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="max-w-2xl min-w-0">
        <h1
          id={PAGE_TITLE_ID}
          tabIndex={-1}
          className="text-[1.75rem] leading-tight font-semibold tracking-tight outline-none sm:text-3xl"
        >
          {title}
        </h1>
        {intro ? <p className="mt-2 text-muted">{intro}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </header>
  );
}
