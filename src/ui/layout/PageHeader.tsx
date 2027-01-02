import { Search } from 'lucide-react';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { PageFigure } from '../figures/PageFigure';
import type { Area } from '../figures/page-figures';
import { cx } from '../cx';
import { holdKeyboard } from '../hooks/keyboard-handoff';
import { fitFont } from '../text-fit';
import { windowTitle } from './window-title';
import { Morph } from '../motion/Morph';

export const PAGE_TITLE_ID = 'page-title';

/**
 * Bei großer Schrift auf schmalen Handys wird der Titel nur so weit kleiner, dass sein längstes
 * Wort in eine Zeile passt (`--title-fit`), statt mitten im Wort zu brechen. Nie kleiner als
 * 1,125rem, damit er über dem Fließtext bleibt; ein Wort, das selbst dann nicht passt, bricht um.
 * Wächst er beim Herunterziehen (compact-title.ts), dann vom linken Rand aus wie in iOS.
 */
const TITLE_CLASS =
  'origin-left text-[length:clamp(1.125rem,var(--title-fit),2.125rem)] leading-[1.2] font-bold tracking-[-0.018em] outline-none sm:text-[length:clamp(1.125rem,var(--title-fit),2.5rem)]';

/** Der Suchknopf neben dem Titel: 2,75rem breit, dazu 1rem Abstand. */
const SEARCH_ROOM = '3.75rem';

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
  const fit = {
    '--title-fit': fitFont(title, { tracking: -0.018, room: search ? SEARCH_ROOM : '0px' }),
  } as CSSProperties;

  // Mit Suchknopf steht nur der Titel neben der Lupe; die Einleitung läuft darunter über die
  // volle Breite, statt neben dem Knopf (bei großer Schrift auf dem Handy) eine schmale Spalte zu
  // bilden. Ab der Seitenleiste fehlt die Lupe, die Einleitung bleibt dann einfach unterm Titel.
  return (
    <header
      className={cx(
        '@container relative isolate mb-5 gap-4 sm:mb-8',
        search
          ? 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-y-0'
          : 'flex flex-wrap items-end justify-between',
      )}
    >
      {figure ? (
        <PageFigure
          area={figure}
          className="absolute -top-10 -right-14 -z-10 size-56 [mask-image:linear-gradient(205deg,black_38%,transparent_78%)] text-sand/30 sm:-top-16 sm:-right-20 sm:size-80 lg:-right-8"
        />
      ) : null}
      <div className={cx('max-w-2xl min-w-0', search && 'contents')}>
        {titleTransition ? (
          <Morph name={titleTransition}>
            <h1 id={PAGE_TITLE_ID} tabIndex={-1} className={cx(TITLE_CLASS, 'w-fit')} style={fit}>
              {title}
            </h1>
          </Morph>
        ) : (
          <h1 id={PAGE_TITLE_ID} tabIndex={-1} className={TITLE_CLASS} style={fit}>
            {title}
          </h1>
        )}
        {intro ? (
          <p className={cx('mt-3 max-w-[60ch] text-muted', search && 'col-span-full row-start-2')}>
            {intro}
          </p>
        ) : null}
      </div>
      {actions ? (
        // Höchstens so breit wie die Zeile: Passen die Knöpfe nicht nebeneinander, brechen sie um.
        <div className="flex max-w-full shrink-0 flex-wrap gap-2">{actions}</div>
      ) : null}
      {search ? (
        <Link
          to="/suche"
          aria-label={t('nav.search')}
          // Am iPhone kommt die Tastatur gleich mit der Suche (D-186).
          onClick={holdKeyboard}
          className="col-start-2 row-start-1 flex size-11 shrink-0 items-center justify-center self-center rounded-full bg-[var(--fill)] text-fg transition-colors duration-150 hover:bg-[var(--fill-hover)] lg:hidden"
        >
          <Search aria-hidden="true" className="size-[1.3rem]" strokeWidth={2.4} />
        </Link>
      ) : null}
    </header>
  );
}
