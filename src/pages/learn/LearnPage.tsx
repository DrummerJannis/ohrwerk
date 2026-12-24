import { ArrowRight, BookAudio, ChevronRight, Compass, type LucideIcon } from 'lucide-react';
import { useId, useMemo, ViewTransition } from 'react';
import { Link } from 'react-router';
import { SEP, t } from '@/content/i18n';
import type { CourseState } from '@/learning/courses/progress';
import { libraryTotal } from '@/pages/library/areas';
import { buttonClasses, ListSection } from '@/ui/components';
import { cx } from '@/ui/cx';
import { PageHeader } from '@/ui/layout/PageHeader';
import { PageFallback } from '@/ui/layout/PageFallback';
import { CourseBadge } from '@/ui/learn/CourseBadge';
import { COURSE_GROUPS } from '@/ui/learn/course-groups';
import { coursePath } from '@/ui/learn/paths';
import { sectionName } from '@/ui/learn/sections';
import { useCourseStates } from '@/ui/learn/use-learning';

/** Eine Kurskarte: die ganze Karte ist der Link, der laufende Kurs ist hervorgehoben. */
function CourseItem({ state }: { state: CourseState }) {
  const metaId = useId();
  const total = state.units.length;
  const done = state.current === null;
  const started =
    state.completedCount > 0 ||
    state.units.some((u) => u.lessons.some((l) => l.status === 'passed'));
  const active = started && !done;
  const meta = done
    ? `${t('learn.courseDone')}${SEP}${t('learn.progress', { done: state.completedCount, total })}`
    : t('learn.courseMeta', {
        done: state.completedCount,
        total,
        section: t('learn.sectionShort', {
          number: state.section,
          name: sectionName(state.section),
        }),
      });

  const id = state.course.id;

  // Die ganze Karte ist anklickbar, der Link selbst sitzt aber nur auf dem Titel (die Fläche
  // kommt über ::after). So heißt er für Screenreader genau wie der Kurs; Fortschritt und
  // Beschreibung lesen sie als Beschreibung dazu.
  return (
    <li
      className={cx(
        'group relative flex h-full items-start gap-4 border-b border-border px-2 py-4 transition-colors duration-150 hover:bg-surface sm:px-3 sm:py-5',
        active && 'bg-accent-soft hover:bg-accent-soft',
      )}
    >
      {/* Öffnet man den Kurs (oder kommt von ihm zurück), fliegen Abzeichen und Titel an ihren
          Platz auf der Kursseite: gleiche Namen dort (CoursePage). */}
      <ViewTransition name={`kurs-abzeichen-${id}`} share="morph" default="none">
        <CourseBadge
          courseId={id}
          ratio={total > 0 ? state.completedCount / total : 0}
          done={done}
        />
      </ViewTransition>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <ViewTransition name={`kurs-titel-${id}`} share="morph" default="none">
            <h3 className="min-w-0 pt-0.5 text-lg leading-snug font-bold tracking-tight hyphenate">
              <Link
                to={coursePath(id)}
                aria-describedby={metaId}
                className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
              >
                {state.course.title}
              </Link>
            </h3>
          </ViewTransition>
          {active ? (
            <span
              aria-hidden="true"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-fg"
            >
              {t('learn.continue')}
              <ArrowRight className="size-3.5" />
            </span>
          ) : (
            <ChevronRight
              aria-hidden="true"
              className="mt-1 ml-auto size-5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          )}
        </div>
        <p id={metaId} className={cx('mt-0.5 text-sm', done ? 'text-success' : 'text-muted')}>
          {meta}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{state.course.description}</p>
      </div>
    </li>
  );
}

/** Einstieg neben den Kursen: Einstufung und Klangbibliothek (D-136). */
function StartPoint({
  id,
  icon: Icon,
  title,
  text,
  to,
  link,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  to: string;
  link: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge)]"
      >
        <Icon className="size-6" />
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <h2 id={id} className="font-bold">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted">{text}</p>
      </div>
      <Link to={to} className={buttonClasses('secondary', 'sm')}>
        {link}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}

/** Kursübersicht: die Kurse in vier Gruppen, jede Karte mit Fortschritt und Abschnitt. */
export function LearnPage() {
  const states = useCourseStates();
  const sounds = useMemo(() => libraryTotal(), []);

  return (
    <>
      <PageHeader title={t('learn.title')} intro={t('learn.intro')} search figure="learn" />
      <div className="mb-10 grid divide-y divide-border rounded-card bg-surface md:grid-cols-2 md:divide-x md:divide-y-0">
        <StartPoint
          id="placement-card"
          icon={Compass}
          title={t('placement.cardTitle')}
          text={t('placement.cardText')}
          to="/lernen/einstufung"
          link={t('placement.cardLink')}
        />
        <StartPoint
          id="library-card"
          icon={BookAudio}
          title={t('library.title')}
          text={t('library.learnText', { count: sounds })}
          to="/ueben/klaenge"
          link={t('library.learnLink')}
        />
      </div>
      {states ? (
        <div className="flex flex-col gap-10">
          {COURSE_GROUPS.map((group) => {
            const list = group.courses.flatMap((id) => states.filter((s) => s.course.id === id));
            if (list.length === 0) return null;
            return (
              <ListSection key={group.id} title={t(group.title)} description={t(group.text)}>
                <ul className="grid grid-cols-1 border-t border-border xl:grid-cols-2 xl:gap-x-8">
                  {list.map((state) => (
                    <CourseItem key={state.course.id} state={state} />
                  ))}
                </ul>
              </ListSection>
            );
          })}
        </div>
      ) : (
        <PageFallback />
      )}
    </>
  );
}
