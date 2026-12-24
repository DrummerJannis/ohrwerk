import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { t } from '@/content/i18n';
import { LinkList, LinkRow, ListSection } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { courseIcon } from '@/ui/learn/course-icons';
import { TitleWithCount } from './TitleWithCount';
import {
  areaFromLegacySlug,
  areaItems,
  LIBRARY_AREAS,
  LIBRARY_SECTIONS,
  libraryArea,
  libraryAreaPath,
} from './areas';

/**
 * Klangbibliothek (D-136): alle Bereiche auf einen Blick, mit der Zahl ihrer Klänge. Die
 * Klänge selbst liegen auf den Bereichsseiten.
 */
export function LibraryPage() {
  const [params] = useSearchParams();
  const counts = useMemo(
    () => new Map(LIBRARY_AREAS.map((area) => [area, areaItems(area).size])),
    [],
  );
  // Alte Adressen aus dem Klanglexikon (D-135): „?art=akkorde“ führt zum Bereich.
  const legacy = areaFromLegacySlug(params.get('art'));
  if (legacy) return <Navigate to={libraryAreaPath(legacy)} replace />;

  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('library.title')} intro={t('library.intro', { count: total })} />
      <div className="flex flex-col gap-10">
        {LIBRARY_SECTIONS.map((section) => (
          <ListSection
            key={section.key}
            title={t(`library.sections.${section.key}` as 'library.sections.tones')}
            description={t(`library.sections.${section.key}Text` as 'library.sections.tonesText')}
          >
            <LinkList>
              {section.areas.map((area) => {
                return (
                  <LinkRow
                    key={area}
                    to={libraryAreaPath(area)}
                    icon={courseIcon(libraryArea(area).course)}
                    title={
                      <TitleWithCount
                        title={t(`library.areas.${area}`)}
                        label={t('library.count', { count: counts.get(area) ?? 0 })}
                      />
                    }
                    description={t(`library.areaTexts.${area}`)}
                  />
                );
              })}
            </LinkList>
          </ListSection>
        ))}
      </div>
    </>
  );
}
