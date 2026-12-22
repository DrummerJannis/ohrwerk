import { BarChart3, BookOpen, Gauge, Layers } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { t } from '@/content/i18n';
import { Tabs } from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';
import { CardsTab } from './stats/CardsTab';
import { CoursesTab } from './stats/CoursesTab';
import { DetailsTab } from './stats/DetailsTab';
import { OverviewTab } from './stats/OverviewTab';

const VIEWS = ['ueberblick', 'kurse', 'details', 'karten'] as const;
type View = (typeof VIEWS)[number];

const isView = (value: string | null): value is View =>
  value !== null && (VIEWS as readonly string[]).includes(value);

/** Statistik mit Dashboard: Überblick, Kurse, Details (Diagramme) und Lernkarten. */
export function StatsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('ansicht');
  const view: View = isView(raw) ? raw : 'ueberblick';
  const options = [
    { value: 'ueberblick', label: t('stats.tabOverview'), icon: <Gauge /> },
    { value: 'kurse', label: t('stats.tabCourses'), icon: <BookOpen /> },
    { value: 'details', label: t('stats.tabDetails'), icon: <BarChart3 /> },
    { value: 'karten', label: t('stats.tabCards'), icon: <Layers /> },
  ] as const;

  return (
    <>
      <PageHeader title={t('stats.title')} intro={t('stats.intro')} figure="stats" />
      <Tabs
        label={t('stats.tabs')}
        options={options}
        value={view}
        onChange={(next) => {
          setParams(next === 'ueberblick' ? {} : { ansicht: next }, { replace: true });
        }}
      >
        {view === 'ueberblick' ? <OverviewTab /> : null}
        {view === 'kurse' ? <CoursesTab /> : null}
        {view === 'details' ? <DetailsTab /> : null}
        {view === 'karten' ? <CardsTab /> : null}
      </Tabs>
    </>
  );
}
