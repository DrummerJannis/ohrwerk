import { useLiveQuery } from 'dexie-react-hooks';
import { CircleCheck, CircleDashed } from 'lucide-react';
import { useMemo } from 'react';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { DIRECTIONS } from '@/exercises/intervals/items';
import { dayKey } from '@/learning/streak';
import { INTERVALS } from '@/theory/intervals';
import { Card, ProgressBar, VisuallyHidden } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { PageHeader } from '@/ui/layout/PageHeader';
import { courseById } from '@/ui/learn/catalog';
import { cardOverview } from '@/ui/learn/gold';
import { useRecentLessons, useToday } from '@/ui/learn/use-learning';
import { useSettings } from '@/state/settings-store';
import { intervalTable, lastDays, totals, type Cell } from '@/ui/stats/aggregate';

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
const dateFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });
const dateTime = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function percent(value: number): string {
  return `${String(Math.round(value * 100))} %`;
}

function dateOf(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string | null }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
      {hint ? <dd className="mt-0.5 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}

/** Übungsminuten der letzten 7 Tage: eine Reihe, ein Farbton, Werte bei heute und beim Maximum. */
function WeekChart({ days, today }: { days: ReturnType<typeof lastDays>; today: string }) {
  const max = Math.max(...days.map((d) => d.minutes));
  const scale = Math.max(max, 10);
  const maxIndex = days.findIndex((d) => d.minutes === max && max > 0);
  const label = (key: string) => weekday.format(dateOf(key)).replace('.', '');

  return (
    <>
      <div aria-hidden="true" className="relative h-40">
        <div className="absolute inset-x-0 bottom-6 border-t border-border" />
        <ol className="absolute inset-0 grid grid-cols-7">
          {days.map((d, i) => {
            const isToday = d.day === today;
            const showValue = d.minutes > 0 && (isToday || i === maxIndex);
            const height = d.minutes > 0 ? Math.max(4, (d.minutes / scale) * 104) : 0;
            return (
              <li
                key={d.day}
                className="group relative flex flex-col items-center justify-end pb-6"
              >
                {showValue ? (
                  <span className="mb-1 text-xs font-medium text-fg tabular-nums">
                    {t('stats.minutes', { value: d.minutes })}
                  </span>
                ) : null}
                <span
                  className="w-full max-w-6 rounded-t bg-accent"
                  style={{ height: `${String(height)}px` }}
                />
                <span
                  className={cx(
                    'absolute bottom-0 text-xs',
                    isToday ? 'font-semibold text-fg' : 'text-muted',
                  )}
                >
                  {label(d.day)}
                </span>
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-control border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap shadow-card group-hover:block">
                  {t('stats.dayMinutes', {
                    day: `${label(d.day)} ${dateFormat.format(dateOf(d.day))}`,
                    value: d.minutes,
                  })}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <VisuallyHidden>
        <table>
          <caption>{t('stats.week')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('stats.day')}</th>
              <th scope="col">{t('stats.practiceTime')}</th>
              <th scope="col">{t('stats.lessons')}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <th scope="row">
                  {label(d.day)} {dateFormat.format(dateOf(d.day))}
                </th>
                <td>{t('stats.minutes', { value: d.minutes })}</td>
                <td>{d.lessons}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </>
  );
}

function CellValue({ cell }: { cell: Cell | undefined }) {
  if (!cell || cell.asked === 0) return <span className="text-muted">{t('stats.noData')}</span>;
  const ratio = cell.correct / cell.asked;
  return (
    <span className="flex flex-col items-end gap-1">
      <span>
        {percent(ratio)} <span className="text-muted">({cell.asked})</span>
      </span>
      <span aria-hidden="true" className="block">
        <ProgressBar
          value={ratio * 100}
          label={percent(ratio)}
          tone={ratio >= 0.8 ? 'success' : 'accent'}
          className="h-1 w-16"
        />
      </span>
    </span>
  );
}

/** Einfache Statistik: heute, Streak, Woche, Trefferquote je Intervall, letzte Lektionen. */
export function StatsPage() {
  const names = useNoteNames();
  const goal = useSettings((s) => s.dailyGoal);
  const today = useToday();
  const recent = useRecentLessons(10);
  const days = useLiveQuery(() => db.daily.toArray(), []);
  const attempts = useLiveQuery(
    () => db.attempts.where('exercise').equals('interval.identify').toArray(),
    [],
  );
  const todayKey = dayKey(new Date());
  const week = useMemo(() => (days ? lastDays(days, todayKey) : null), [days, todayKey]);
  const sum = useMemo(() => (days ? totals(days) : null), [days]);
  const table = useMemo(() => (attempts ? intervalTable(attempts) : null), [attempts]);
  const rows = INTERVALS.filter((iv) => table?.has(iv.id));
  const cards = useLiveQuery(() => cardOverview(), []);
  const thresholds = useLiveQuery(
    () => db.measurements.where('kind').equals('pitchThreshold').sortBy('at'),
    [],
  );
  const lastThreshold = thresholds?.at(-1);
  const firstThreshold = thresholds?.[0];

  return (
    <>
      <PageHeader title={t('stats.title')} intro={t('stats.intro')} />
      <div className="flex flex-col gap-6">
        {today ? (
          <section aria-labelledby="stats-today">
            <h2 id="stats-today" className="mb-3 text-lg font-semibold">
              {t('stats.today')}
            </h2>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile
                label={t('stats.practiceTime')}
                value={t('stats.minutes', { value: Math.round(today.today.seconds / 60) })}
              />
              <StatTile
                label={t('stats.questions')}
                value={String(today.today.questions)}
                hint={
                  today.today.questions > 0
                    ? t('stats.accuracyValue', {
                        value: percent(today.today.correct / today.today.questions),
                      })
                    : null
                }
              />
              <StatTile
                label={t('stats.lessons')}
                value={String(today.today.lessons)}
                hint={t('start.goalValue', { done: Math.min(today.today.lessons, goal), goal })}
              />
              <StatTile
                label={t('stats.streak')}
                value={
                  today.streak.days === 1
                    ? t('start.streakOne')
                    : t('stats.streakValue', { value: today.streak.days })
                }
                hint={
                  today.streak.days > 0 && !today.streak.activeToday ? t('start.streakKeep') : null
                }
              />
            </dl>
          </section>
        ) : null}

        {cards && cards.total > 0 ? (
          <section aria-labelledby="stats-cards">
            <h2 id="stats-cards" className="mb-3 text-lg font-semibold">
              {t('stats.cards')}
            </h2>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile label={t('stats.cardsTotal')} value={String(cards.total)} />
              <StatTile label={t('stats.cardsDue')} value={String(cards.due)} />
              <StatTile
                label={t('stats.cardsMastered')}
                value={String(cards.mastered)}
                hint={t('stats.cardsMasteredHint')}
              />
              <StatTile
                label={t('stats.threshold')}
                value={
                  lastThreshold
                    ? t('threshold.result', { cents: Math.round(lastThreshold.value) })
                    : t('stats.noData')
                }
                hint={
                  firstThreshold && lastThreshold && firstThreshold !== lastThreshold
                    ? t('stats.thresholdFirst', { cents: Math.round(firstThreshold.value) })
                    : null
                }
              />
            </dl>
          </section>
        ) : null}

        {week && sum ? (
          <Card title={t('stats.week')}>
            <WeekChart days={week} today={todayKey} />
            <p className="mt-4 text-sm text-muted">
              {t('stats.totalLine', {
                minutes: sum.minutes,
                questions: sum.questions,
                lessons: sum.lessons,
              })}
              {sum.accuracy !== null
                ? ` · ${t('stats.accuracyValue', { value: percent(sum.accuracy) })}`
                : ''}
            </p>
          </Card>
        ) : null}

        <Card title={t('stats.byInterval')} description={t('stats.byIntervalHint')}>
          {rows.length === 0 ? (
            <p className="text-sm text-muted">{t('stats.empty')}</p>
          ) : (
            // Auf schmalen Bildschirmen seitlich scrollbar, dann auch per Tastatur erreichbar.
            <div
              role="region"
              aria-label={t('stats.byInterval')}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
              className="-mx-2 overflow-x-auto"
            >
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th scope="col" className="px-2 py-2 text-left font-medium">
                      {t('stats.interval')}
                    </th>
                    {DIRECTIONS.map((d) => (
                      <th key={d} scope="col" className="px-2 py-2 text-right font-medium">
                        {t(`directions.${d}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((iv) => {
                    const row = table?.get(iv.id);
                    return (
                      <tr key={iv.id} className="border-b border-border last:border-0">
                        <th scope="row" className="px-2 py-2 text-left font-medium">
                          {names.interval(iv.id)}
                        </th>
                        {DIRECTIONS.map((d) => (
                          <td key={d} className="px-2 py-2 text-right">
                            <CellValue cell={row?.[d]} />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={t('stats.recent')}>
          {recent && recent.length > 0 ? (
            <ul className="divide-y divide-border">
              {recent.map((r) => {
                const course = courseById(r.courseId);
                const unit = course?.units.find((u) => `${course.id}.${u.slug}` === r.unitId);
                return (
                  <li key={r.id} className="flex items-center gap-3 py-2.5">
                    {r.passed ? (
                      <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                    ) : (
                      <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-muted" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {unit ? `${unit.title} · ${r.title}` : r.title}
                      </span>
                      <span className="block text-sm text-muted">
                        {dateTime.format(new Date(r.at))} ·{' '}
                        {r.passed
                          ? t('stats.passed')
                          : r.tempoMissed
                            ? t('stats.failedTempo')
                            : t('stats.failed')}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums">
                      {t('stats.resultValue', { accuracy: Math.round(r.accuracy * 100) })}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t('stats.recentEmpty')}</p>
          )}
        </Card>
      </div>
    </>
  );
}
