import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import type { CourseState } from '@/learning/courses/progress';
import { buttonClasses, Card, ProgressBar } from '@/ui/components';
import { useCourseStates } from '@/ui/learn/use-learning';
import { courseNumbers, type CourseNumbers } from '@/ui/stats/dashboard';
import { percent, secondsValue, shortDate } from '@/ui/stats/format';

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs hyphenate text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function CourseRow({ state, numbers }: { state: CourseState; numbers: CourseNumbers | undefined }) {
  const total = state.units.length;
  const done = state.completedCount;
  const gold = state.units.filter((u) => u.status === 'gold').length;
  const finished = state.current === null;
  const progressText = t('stats.courseUnits', { done, total });
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold">{state.course.title}</h3>
        <Link
          to={`/lernen/${state.course.id}`}
          aria-label={t('stats.courseOpenLabel', { course: state.course.title })}
          className={buttonClasses('ghost', 'sm')}
        >
          {t('stats.courseOpen')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ProgressBar
        value={done}
        max={total}
        label={state.course.title}
        valueText={progressText}
        tone={finished ? 'success' : 'accent'}
        className="mt-2"
      />
      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        {finished ? (
          <span className="inline-flex items-center gap-1 font-medium text-success">
            <Trophy aria-hidden="true" className="size-4" />
            {t('stats.courseDone')}
          </span>
        ) : (
          <span>{progressText}</span>
        )}
        {gold > 0 ? <span>· {t('stats.courseGold', { value: gold })}</span> : null}
      </p>
      {numbers ? (
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact
            label={t('stats.courseAccuracy')}
            value={numbers.accuracy === null ? t('stats.noData') : percent(numbers.accuracy)}
          />
          <Fact label={t('stats.courseQuestions')} value={String(numbers.questions)} />
          <Fact
            label={t('stats.courseTempo')}
            value={
              numbers.medianRtMs === null
                ? t('stats.noData')
                : t('stats.seconds', { value: secondsValue(numbers.medianRtMs) })
            }
          />
          <Fact
            label={t('stats.courseLast')}
            value={numbers.lastAt === null ? t('stats.noData') : shortDate(numbers.lastAt)}
          />
        </dl>
      ) : null}
    </li>
  );
}

/** Reiter „Kurse“: Fortschritt, Trefferquote und Tempo je Kurs. */
export function CoursesTab() {
  const states = useCourseStates();
  const data = useLiveQuery(async () => {
    const [sessions, results] = await Promise.all([
      db.sessions.toArray(),
      db.lessonResults.toArray(),
    ]);
    return { sessions, results };
  }, []);
  const numbers = useMemo(() => (data ? courseNumbers(data.sessions, data.results) : null), [data]);
  if (!states || !numbers) return null;

  const started = states
    .filter((s) => s.completedCount > 0 || numbers.has(s.course.id))
    .sort(
      (a, b) =>
        (numbers.get(b.course.id)?.lastAt ?? 0) - (numbers.get(a.course.id)?.lastAt ?? 0) ||
        b.completedCount - a.completedCount,
    );
  const waiting = states.filter((s) => !started.includes(s));

  return (
    <div className="flex flex-col gap-6">
      <Card title={t('stats.coursesStarted')}>
        {started.length > 0 ? (
          <ul className="divide-y-[0.5px] divide-[var(--separator)]">
            {started.map((s) => (
              <CourseRow key={s.course.id} state={s} numbers={numbers.get(s.course.id)} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t('stats.coursesEmpty')}</p>
        )}
      </Card>
      {waiting.length > 0 ? (
        <Card title={t('stats.coursesNotStarted')} description={t('stats.coursesNotStartedHint')}>
          <ul className="flex flex-wrap gap-2">
            {waiting.map((s) => (
              <li key={s.course.id}>
                <Link
                  to={`/lernen/${s.course.id}`}
                  className="inline-flex min-h-10 items-center rounded-full bg-[var(--fill)] px-3 text-sm font-medium transition-colors duration-150 hover:bg-[var(--fill-hover)]"
                >
                  {s.course.title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
