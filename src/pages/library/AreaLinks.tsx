import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { courseIcon } from '@/ui/learn/course-icons';
import { LIBRARY_AREAS, libraryArea, libraryAreaPath } from './areas';

/** Alle Bereiche der Klangbibliothek als kurze Links, z. B. auf der Übersicht „Üben“. */
export function AreaLinks() {
  return (
    <nav aria-label={t('library.areasLabel')}>
      <ul className="flex flex-wrap gap-2">
        {LIBRARY_AREAS.map((area) => {
          const Icon = courseIcon(libraryArea(area).course);
          return (
            <li key={area}>
              <Link
                to={libraryAreaPath(area)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium transition-colors duration-150 hover:border-border-strong hover:bg-surface-2"
              >
                <Icon aria-hidden="true" className="size-4 text-accent" />
                {t(`library.areas.${area}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
