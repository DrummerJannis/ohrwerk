import { useLiveQuery } from 'dexie-react-hooks';
import { Award, CircleCheck, CircleDashed, Flag, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SEP, t } from '@/content/i18n';
import { exerciseTitle } from '@/content/exercise-titles';
import { formatGrade } from '@/learning/exam';
import { dayKey } from '@/learning/streak';
import { db } from '@/data/db';
import { buttonClasses, Card, KeepNumber, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { courseById } from '@/ui/learn/catalog';
import { cardOverview } from '@/ui/learn/gold';
import { useRecentLessons, useToday } from '@/ui/learn/use-learning';
import { useLabeler } from '@/ui/session/labels';
import { useSettings } from '@/state/settings-store';
import { lastDays, totals } from '@/ui/stats/aggregate';
import { BarChart } from '@/ui/stats/BarChart';
import {
  itemStats,
  RECENT_WINDOW,
  strengthsAndWeaknesses,
  weekReview,
  type ItemStat,
  type PeriodSummary,
} from '@/ui/stats/dashboard';
import { dateTime, percent, percentDown, shortDate, weekdayShort } from '@/ui/stats/format';
import { StatGrid } from '@/ui/stats/StatGrid';
import { StatTile } from '@/ui/stats/StatTile';
import { wordBasis } from '@/ui/text-fit';

const MIN_ATTEMPTS = 5;

function unitTitle(courseId: string, unitId: string): string | null {
  const course = courseById(courseId);
  return course?.units.find((u) => `${course.id}.${u.slug}` === unitId)?.title ?? null;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-xl font-bold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

function TodayTiles() {
  const today = useToday();
  const goal = useSettings((s) => s.dailyGoal);
  if (!today) return null;
  const { questions, correct, lessons, seconds } = today.today;
  return (
    <Section id="stats-today" title={t('stats.today')}>
      <StatGrid>
        <StatTile
          label={t('stats.practiceTime')}
          value={t('stats.minutes', { value: Math.round(seconds / 60) })}
        />
        <StatTile
          label={t('stats.questions')}
          value={String(questions)}
          hint={
            questions > 0 ? t('stats.accuracyValue', { value: percent(correct / questions) }) : null
          }
        />
        <StatTile
          label={t('stats.lessons')}
          value={String(lessons)}
          hint={t('start.goalValue', { done: Math.min(lessons, goal), goal })}
        />
        <StatTile
          label={t('stats.streak')}
          value={
            today.streak.days === 1
              ? t('start.streakOne')
              : t('stats.streakValue', { value: today.streak.days })
          }
          hint={
            today.streak.days > 0 && !today.streak.activeToday
              ? t('start.streakKeep')
              : today.streak.freezes === 1
                ? t('dayMoment.freezesOne')
                : today.streak.freezes > 1
                  ? t('dayMoment.freezesMany', { value: today.streak.freezes })
                  : null
          }
        />
      </StatGrid>
    </Section>
  );
}

function Trend({ now, before }: { now: number; before: number }) {
  if (now === before) return null;
  const Icon = now > before ? TrendingUp : TrendingDown;
  return <Icon aria-hidden="true" className="mr-1 inline size-4 align-[-0.15em]" />;
}

function reviewMessage(current: PeriodSummary, previous: PeriodSummary, first: string | null) {
  if (current.minutes === 0 && current.questions === 0) return t('stats.reviewNone');
  if (first !== null && first >= current.from) return t('stats.reviewFirst');
  if (current.minutes > previous.minutes * 1.1) return t('stats.reviewMore');
  if (current.minutes < previous.minutes * 0.9) return t('stats.reviewLess');
  return t('stats.reviewSame');
}

function WeekCard() {
  const todayKey = dayKey(new Date());
  const data = useLiveQuery(async () => {
    const [days, results, cards, exams, progress] = await Promise.all([
      db.daily.toArray(),
      db.lessonResults.toArray(),
      db.cards.toArray(),
      db.exams.toArray(),
      db.unitProgress.toArray(),
    ]);
    return { days, results, cards, exams, progress };
  }, []);
  const review = useMemo(() => (data ? weekReview(data, todayKey) : null), [data, todayKey]);
  const week = useMemo(() => (data ? lastDays(data.days, todayKey) : null), [data, todayKey]);
  const sum = useMemo(() => (data ? totals(data.days) : null), [data]);
  if (!data || !review || !week || !sum) return null;
  const { current, previous } = review;
  const first = data.days.reduce<string | null>(
    (min, d) => (d.seconds > 0 && (min === null || d.day < min) ? d.day : min),
    null,
  );
  const extras = [
    { label: t('stats.newCards'), value: current.newCards },
    { label: t('stats.milestones'), value: current.milestones },
    { label: t('stats.unitsDone'), value: current.units },
    { label: t('stats.exams'), value: current.exams },
  ].filter((e) => e.value > 0);
  const before = (value: string) => t('stats.reviewBefore', { value });

  return (
    <Card title={t('stats.review')} description={t('stats.reviewHint')}>
      <p className="mb-4 font-medium">{reviewMessage(current, previous, first)}</p>
      <StatGrid>
        <StatTile
          label={t('stats.practiceTime')}
          value={
            <>
              <Trend now={current.minutes} before={previous.minutes} />
              {t('stats.minutes', { value: current.minutes })}
            </>
          }
          hint={before(t('stats.minutes', { value: previous.minutes }))}
        />
        <StatTile
          label={t('stats.activeDays')}
          value={t('stats.activeDaysValue', { value: current.activeDays })}
          hint={before(String(previous.activeDays))}
        />
        <StatTile
          label={t('stats.questions')}
          value={String(current.questions)}
          hint={before(String(previous.questions))}
        />
        <StatTile
          label={t('stats.accuracy')}
          value={current.accuracy === null ? t('stats.noData') : percent(current.accuracy)}
          hint={before(previous.accuracy === null ? t('stats.noData') : percent(previous.accuracy))}
        />
      </StatGrid>
      {extras.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {extras.map((e) => (
            <li key={e.label} className="rounded-full bg-[var(--fill)] px-3 py-1">
              {e.label}: <span className="font-semibold">{e.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <h3 className="mt-6 mb-2 text-sm font-medium text-muted">{t('stats.week')}</h3>
      <BarChart
        caption={t('stats.week')}
        labelHeader={t('stats.day')}
        valueHeader={t('stats.practiceTime')}
        minScale={10}
        current={todayKey}
        data={week.map((d) => ({
          key: d.day,
          axis: weekdayShort(d.day),
          label: `${weekdayShort(d.day)} ${shortDate(d.day)}`,
          value: d.minutes,
          display: t('stats.minutes', { value: d.minutes }),
        }))}
      />
      <p className="mt-3 text-sm text-muted">
        {t('stats.totalLine', {
          minutes: sum.minutes,
          questions: sum.questions,
          lessons: sum.lessons,
        })}
        {sum.accuracy !== null
          ? `${SEP}${t('stats.accuracyValue', { value: percent(sum.accuracy) })}`
          : ''}
      </p>
    </Card>
  );
}

function ItemList({ items, tone }: { items: ItemStat[]; tone: 'success' | 'accent' }) {
  const labeler = useLabeler();
  return (
    <ul className="divide-y-[0.5px] divide-[var(--separator)]">
      {items.map((s) => {
        const rate = s.recentCorrect / s.recentAsked;
        const text = t('stats.itemRate', { correct: s.recentCorrect, total: s.recentAsked });
        return (
          <li key={s.item} className="py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-medium hyphenate">{labeler.item(s.item)}</span>
                <span className="block text-sm text-muted">{exerciseTitle(s.exercise)}</span>
              </span>
              <span className="shrink-0 text-sm tabular-nums">{percent(rate)}</span>
            </div>
            <ProgressBar
              value={rate * 100}
              label={`${labeler.item(s.item)}: ${text}`}
              valueText={text}
              tone={tone}
              className="mt-1.5 h-1.5"
            />
          </li>
        );
      })}
    </ul>
  );
}

function StrengthsCard() {
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const split = useMemo(
    () =>
      attempts ? strengthsAndWeaknesses(itemStats(attempts).values(), { min: MIN_ATTEMPTS }) : null,
    [attempts],
  );
  if (!split) return null;
  const empty = split.strengths.length === 0 && split.weaknesses.length === 0;
  return (
    <Card
      title={t('stats.strengthsTitle')}
      description={t('stats.strengthsHint', { window: RECENT_WINDOW, min: MIN_ATTEMPTS })}
    >
      {empty ? (
        <p className="text-sm text-muted">{t('stats.strengthsEmpty')}</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="stats-strengths">
            <h3 id="stats-strengths" className="mb-1 font-semibold">
              {t('stats.strengths')}
            </h3>
            {split.strengths.length > 0 ? (
              <ItemList items={split.strengths} tone="success" />
            ) : (
              <p className="py-2 text-sm text-muted">{t('stats.strengthsNone')}</p>
            )}
          </section>
          <section aria-labelledby="stats-weaknesses">
            <h3 id="stats-weaknesses" className="mb-1 font-semibold">
              {t('stats.weaknesses')}
            </h3>
            {split.weaknesses.length > 0 ? (
              <>
                <ItemList items={split.weaknesses} tone="accent" />
                <Link to="/training" className={cx(buttonClasses('secondary'), 'mt-3')}>
                  {t('stats.practiceWeak')}
                </Link>
              </>
            ) : (
              <p className="py-2 text-sm text-muted">{t('stats.weaknessesNone')}</p>
            )}
          </section>
        </div>
      )}
    </Card>
  );
}

function AchievementsCard() {
  const data = useLiveQuery(async () => {
    const [progress, results, exams] = await Promise.all([
      db.unitProgress.toArray(),
      db.lessonResults.toArray(),
      db.exams.toArray(),
    ]);
    return { progress, results, exams };
  }, []);
  if (!data) return null;
  // Je Einheit zählt der erste bestandene Meilenstein.
  const firstPass = new Map<string, (typeof data.results)[number]>();
  for (const r of data.results) {
    if (!r.passed || r.lessonId !== 'meilenstein') continue;
    const known = firstPass.get(r.unitId);
    if (!known || r.at < known.at) firstPass.set(r.unitId, r);
  }
  const recent = [...firstPass.values()].sort((a, b) => b.at - a.at).slice(0, 3);
  const completed = data.progress.filter((p) => p.completedAt !== null).length;
  const gold = data.progress.filter((p) => p.goldAt !== null).length;
  const examsPassed = data.exams.filter((e) => e.passed && e.conditions === 'exam').length;
  if (completed === 0 && firstPass.size === 0 && examsPassed === 0) return null;

  return (
    <Card title={t('stats.achievements')}>
      <StatGrid>
        <StatTile label={t('stats.unitsCompleted')} value={String(completed)} />
        <StatTile label={t('stats.goldUnits')} value={String(gold)} />
        <StatTile label={t('stats.milestonesPassed')} value={String(firstPass.size)} />
        <StatTile label={t('stats.examsPassed')} value={String(examsPassed)} />
      </StatGrid>
      {recent.length > 0 ? (
        <>
          <h3 className="mt-5 mb-1 text-sm font-medium text-muted">{t('stats.lastMilestones')}</h3>
          <ul className="divide-y-[0.5px] divide-[var(--separator)]">
            {recent.map((m) => (
              <li key={m.unitId} className="flex items-center gap-3 py-2">
                <Flag aria-hidden="true" className="size-5 shrink-0 text-success" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium hyphenate">
                    {unitTitle(m.courseId, m.unitId) ?? m.title}
                  </span>
                  <span className="block text-sm text-muted">
                    {courseById(m.courseId)?.title ?? m.courseId} · {shortDate(m.at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Card>
  );
}

function CardsTiles() {
  const cards = useLiveQuery(() => cardOverview(), []);
  const thresholds = useLiveQuery(
    () => db.measurements.where('kind').equals('pitchThreshold').sortBy('at'),
    [],
  );
  if (!cards || cards.total === 0) return null;
  const last = thresholds?.at(-1);
  const first = thresholds?.[0];
  return (
    <Section id="stats-cards" title={t('stats.cards')}>
      <StatGrid>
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
            last ? t('threshold.result', { cents: Math.round(last.value) }) : t('stats.noData')
          }
          hint={
            first && last && first !== last
              ? t('stats.thresholdFirst', { cents: Math.round(first.value) })
              : null
          }
        />
      </StatGrid>
    </Section>
  );
}

function ExamsCard() {
  const exams = useLiveQuery(() => db.exams.orderBy('at').reverse().limit(5).toArray(), []);
  if (!exams || exams.length === 0) return null;
  return (
    <Card
      title={t('stats.examsTitle')}
      actions={
        <Link to="/ueben/pruefung" className={buttonClasses('ghost', 'sm')}>
          {t('stats.examLink')}
        </Link>
      }
    >
      <ul className="divide-y-[0.5px] divide-[var(--separator)]">
        {exams.map((e) => (
          <li key={e.id} className="flex items-center gap-3 py-2.5">
            {e.passed ? (
              <Award aria-hidden="true" className="size-5 shrink-0 text-success" />
            ) : (
              <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-muted" />
            )}
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="min-w-0 flex-1" style={{ flexBasis: wordBasis(e.title) }}>
                <span className="block font-medium hyphenate">{e.title}</span>
                <span className="block text-sm text-muted">
                  {t('stats.examLine', {
                    date: shortDate(e.at),
                    grade: formatGrade(e.grade),
                    share: percentDown(e.share),
                  })}
                </span>
              </span>
              <span className="ms-auto shrink-0 text-sm">
                {e.conditions === 'trial'
                  ? t('stats.examTrial')
                  : e.passed
                    ? t('stats.examPassed')
                    : t('stats.examFailed')}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RecentLessons() {
  const recent = useRecentLessons(10);
  return (
    <Card title={t('stats.recent')}>
      {recent && recent.length > 0 ? (
        <ul className="divide-y-[0.5px] divide-[var(--separator)]">
          {recent.map((r) => {
            const unit = unitTitle(r.courseId, r.unitId);
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                {r.passed ? (
                  <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                ) : (
                  <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-muted" />
                )}
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    className="min-w-0 flex-1"
                    style={{ flexBasis: wordBasis(`${unit ?? ''} ${r.title}`) }}
                  >
                    <span className="block font-medium hyphenate">
                      <KeepNumber>{unit ? `${unit}\u00a0· ${r.title}` : r.title}</KeepNumber>
                    </span>
                    <span className="block text-sm text-muted">
                      {dateTime(r.at)} ·{' '}
                      {r.passed
                        ? t('stats.passed')
                        : r.tempoMissed
                          ? t('stats.failedTempo')
                          : t('stats.failed')}
                    </span>
                  </span>
                  <span className="ms-auto shrink-0 text-sm tabular-nums">
                    {t('stats.resultValue', { accuracy: Math.floor(r.accuracy * 100 + 1e-9) })}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t('stats.recentEmpty')}</p>
      )}
    </Card>
  );
}

/** Reiter „Überblick“: heute, die Woche, Stärken und Schwächen, Erfolge, Lektionen. */
export function OverviewTab() {
  return (
    <div className="flex flex-col gap-8">
      <TodayTiles />
      <WeekCard />
      <StrengthsCard />
      <AchievementsCard />
      <CardsTiles />
      <ExamsCard />
      <RecentLessons />
    </div>
  );
}
