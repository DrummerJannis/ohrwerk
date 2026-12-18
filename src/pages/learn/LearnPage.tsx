import { ArrowRight, CircleCheck, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { buttonClasses, ProgressBar } from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';
import { PageFallback } from '@/ui/layout/PageFallback';
import { coursePath } from '@/ui/learn/paths';
import { sectionName } from '@/ui/learn/sections';
import { useCourseStates } from '@/ui/learn/use-learning';

/** Kursübersicht: eine Karte pro Kurs mit Fortschritt und aktuellem Abschnitt. */
export function LearnPage() {
  const states = useCourseStates();

  return (
    <>
      <PageHeader title={t('learn.title')} intro={t('learn.intro')} />
      <section
        aria-labelledby="placement-card"
        className="mb-5 flex flex-wrap items-center gap-4 rounded-card border border-accent/30 bg-accent-soft p-5 sm:p-6"
      >
        <Compass aria-hidden="true" className="size-8 shrink-0 text-accent" />
        <div className="min-w-0 flex-1 basis-60">
          <h2 id="placement-card" className="text-lg font-semibold">
            {t('placement.cardTitle')}
          </h2>
          <p className="mt-1 text-muted">{t('placement.cardText')}</p>
        </div>
        <Link to="/lernen/einstufung" className={buttonClasses('secondary')}>
          {t('placement.cardLink')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
      {states ? (
        <ul className="grid gap-4">
          {states.map((state) => {
            const total = state.units.length;
            const done = state.current === null;
            const started =
              state.completedCount > 0 ||
              state.units.some((u) => u.lessons.some((l) => l.status === 'passed'));
            return (
              <li key={state.course.id}>
                <article
                  aria-labelledby={`course-${state.course.id}`}
                  className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 id={`course-${state.course.id}`} className="text-xl font-semibold">
                        {state.course.title}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {done
                          ? t('learn.courseDone')
                          : `${t('learn.sectionOf', { number: state.section })} · ${sectionName(state.section)}`}
                      </p>
                    </div>
                    {done ? (
                      <CircleCheck aria-hidden="true" className="size-6 shrink-0 text-success" />
                    ) : null}
                  </div>
                  <p className="mt-3 text-muted">{state.course.description}</p>
                  <ProgressBar
                    className="mt-4"
                    value={state.completedCount}
                    max={total}
                    tone={done ? 'success' : 'accent'}
                    label={t('learn.progress', { done: state.completedCount, total })}
                    valueText={t('learn.progress', { done: state.completedCount, total })}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted tabular-nums">
                      {t('learn.progress', { done: state.completedCount, total })}
                    </p>
                    <Link
                      to={coursePath(state.course.id)}
                      className={buttonClasses(started && !done ? 'primary' : 'secondary')}
                    >
                      {started && !done ? t('learn.continue') : t('learn.open')}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      ) : (
        <PageFallback />
      )}
    </>
  );
}
