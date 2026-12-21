import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Ear,
  CalendarCheck,
  ChevronDown,
  Flame,
  Gauge,
  GitCompareArrows,
  Music,
  Play,
  Repeat2,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { t, type StringKey } from '@/content/i18n';
import { db } from '@/data/db';
import { inDailySelection } from '@/learning/daily-filter';
import { isDue } from '@/learning/srs/srs';
import type { CourseState } from '@/learning/courses/progress';
import { whyNoRecommendation } from '@/learning/courses/recommend';
import { goalProgress, weekdayOf, type WeekDay } from '@/learning/streak';
import { useSettings } from '@/state/settings-store';
import { buttonClasses, Notice, ProgressBar, VisuallyHidden } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, courseById, unitLessons } from '@/ui/learn/catalog';
import { CourseBadge } from '@/ui/learn/CourseBadge';
import { courseIcon } from '@/ui/learn/course-icons';
import { LessonDots } from '@/ui/learn/LessonDots';
import { lessonPath, unitPath } from '@/ui/learn/paths';
import { useRecentLessons, useRecommendation, useToday } from '@/ui/learn/use-learning';

const PRINCIPLES: { key: 'context' | 'contrast' | 'spacing' | 'speed'; icon: LucideIcon }[] = [
  { key: 'context', icon: Ear },
  { key: 'contrast', icon: GitCompareArrows },
  { key: 'spacing', icon: Repeat2 },
  { key: 'speed', icon: Gauge },
];

function isStandalone(displayModeStandalone: boolean): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return displayModeStandalone || nav.standalone === true;
}

/** Werkzeuge, die nicht in der Navigation stehen (die Hauptbereiche hat die Navigation schon). */
const QUICK_LINKS: { to: string; label: StringKey; icon: LucideIcon }[] = [
  { to: '/ueben/intervalle', label: 'start.intervalsLink', icon: courseIcon('intervals') },
  { to: '/ueben/pruefung', label: 'start.examLink', icon: Trophy },
  { to: '/ueben/eselsbruecken', label: 'start.mnemonicsLink', icon: Music },
  { to: '/sound-check', label: 'start.soundCheckLink', icon: AudioLines },
];

/** Keine Lektion vorzuschlagen: sagen, warum, und wohin es weitergeht. */
function NothingNext({ states }: { states: readonly CourseState[] }) {
  const why = whyNoRecommendation(states);
  if (why.kind === 'allDone') {
    return (
      <Notice tone="success" className="mb-6">
        {t('start.allDone')}
      </Notice>
    );
  }
  const text =
    why.kind === 'coreDone'
      ? t('start.coreDone', {
          courses: new Intl.ListFormat('de', { type: 'conjunction' }).format(
            why.extras.map((id) => courseById(id)?.title ?? id),
          ),
        })
      : t('start.blockedNext');
  return (
    <Notice tone={why.kind === 'coreDone' ? 'success' : 'info'} className="mb-6">
      <p>{text}</p>
      <Link to="/lernen" className="mt-2 inline-block font-medium text-accent hover:underline">
        {t('start.toCourses')}
      </Link>
    </Notice>
  );
}

function ContinueCard() {
  const data = useRecommendation();
  if (!data) return <div className="min-h-48" aria-hidden="true" />;
  const rec = data.recommendation;
  if (!rec) return <NothingNext states={data.states} />;
  const course = courseById(rec.courseId);
  const unit = course ? availableUnits(course)[rec.unitIndex] : undefined;
  const lesson = course
    ? unitLessons(course, rec.unitIndex).find((l) => l.id === rec.lessonId)
    : undefined;
  if (!course || !unit || !lesson) return null;
  const title =
    rec.reason === 'start'
      ? t('start.continueStart')
      : rec.reason === 'catchUp'
        ? t('start.continueCatchUp', { course: course.title })
        : t('start.continueTitle');

  const unitState = data.states.find((st) => st.course.id === course.id)?.units[rec.unitIndex];
  const courseState = data.states.find((st) => st.course.id === course.id);
  const ratio = courseState
    ? courseState.completedCount / Math.max(1, courseState.units.length)
    : 0;

  return (
    <section
      aria-labelledby="continue-title"
      className="mb-6 rounded-card border border-accent/40 bg-linear-to-br from-accent-soft via-surface to-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex items-center gap-4">
        <CourseBadge courseId={course.id} ratio={ratio} size="lg" />
        <div className="min-w-0">
          <h2 id="continue-title" className="text-xl font-semibold">
            {title}
          </h2>
          {rec.reason === 'catchUp' ? null : (
            <p className="mt-0.5 text-sm font-medium text-accent">{course.title}</p>
          )}
        </div>
      </div>
      {rec.reason === 'catchUp' ? (
        <p className="mt-3 text-sm text-muted">{t('start.continueCatchUpHint')}</p>
      ) : null}
      <p className="mt-4 font-medium">
        {t('start.continueUnit', { number: rec.unitIndex + 1, title: unit.title })}
      </p>
      <p className="text-sm text-muted">{t('start.continueLesson', { title: lesson.title })}</p>
      {unitState ? <LessonDots lessons={unitState.lessons} className="mt-2" /> : null}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          to={lessonPath(course.id, unit.slug, lesson.id)}
          className={buttonClasses('primary', 'lg')}
        >
          <Play aria-hidden="true" className="size-5" />
          {t('start.startLesson')}
        </Link>
        <Link to={unitPath(course.id, unit.slug)} className={buttonClasses('secondary', 'lg')}>
          <BookOpen aria-hidden="true" className="size-5" />
          {t('learn.booklet')}
        </Link>
      </div>
    </section>
  );
}

function TrainingCard() {
  const minutes = useSettings((s) => s.dailyMinutes);
  const excludedCourses = useSettings((s) => s.dailyExcludedCourses);
  const excludedTopics = useSettings((s) => s.dailyExcludedTopics);
  // Am neuen Tag (auch nach einer Nacht im Hintergrund) neu zählen, was fällig ist.
  const day = useDayKey();
  const stats = useLiveQuery(async () => {
    const now = Date.now();
    const cards = await db.cards.toArray();
    const active = cards.filter(
      (c) => !c.paused && inDailySelection(c, { excludedCourses, excludedTopics }),
    );
    return { total: active.length, due: active.filter((c) => isDue(c, now)).length };
  }, [day, excludedCourses, excludedTopics]);
  if (!stats) return <div className="mb-6 min-h-32" aria-hidden="true" />;
  if (stats.total === 0) return null;
  return (
    <section
      aria-labelledby="training-title"
      className="mb-6 flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div>
        <div className="flex items-center gap-2">
          <CalendarCheck aria-hidden="true" className="size-5 text-accent" />
          <h2 id="training-title" className="text-lg font-semibold">
            {t('daily.title')}
          </h2>
        </div>
        <p className="mt-1 text-sm text-muted">{t('daily.cardIntro')}</p>
        <p className="mt-2 text-sm">
          <span className={stats.due > 0 ? 'font-medium text-fg' : 'text-muted'}>
            {stats.due === 0
              ? t('daily.dueNone')
              : stats.due === 1
                ? t('daily.dueOne')
                : t('daily.due', { count: stats.due })}
          </span>
          <span className="text-muted">
            {' · '}
            {t('daily.cards', { count: stats.total })}
            {' · '}
            {t('daily.length', { value: minutes })}
          </span>
        </p>
      </div>
      <Link to="/training" className={buttonClasses(stats.due > 0 ? 'primary' : 'secondary', 'lg')}>
        <Play aria-hidden="true" className="size-5" />
        {t('daily.start')}
      </Link>
    </section>
  );
}

function WeekStrip({ week }: { week: readonly WeekDay[] }) {
  const names = t('start.weekdays').split(',');
  const count = week.filter((d) => d.active).length;
  return (
    <div className="mt-3">
      <VisuallyHidden>{t('start.weekSummary', { count })}</VisuallyHidden>
      <ol aria-hidden="true" className="grid grid-cols-7 gap-0.5">
        {week.map((d) => (
          <li key={d.day} className="flex min-w-0 flex-col items-center gap-1">
            <span
              className={cx(
                'flex aspect-square w-full max-w-5 items-center justify-center rounded-full sm:max-w-6',
                d.active ? 'bg-warning-soft text-warning' : 'bg-surface-3',
                d.isToday && !d.active && 'ring-2 ring-warning/60 ring-inset',
              )}
            >
              {d.active ? <Flame className="size-3 sm:size-3.5" fill="currentColor" /> : null}
            </span>
            <span
              className={cx(
                'text-[0.625rem] leading-none',
                d.isToday ? 'font-semibold text-fg' : 'text-muted',
              )}
            >
              {names[weekdayOf(d.day)]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function DailyCards() {
  const today = useToday();
  const goal = useSettings((s) => s.dailyGoal);
  if (!today) return <div className="mb-6 min-h-32" aria-hidden="true" />;
  const progress = goalProgress(today.today.lessons, goal);
  const streak = today.streak;
  return (
    // Zwei Spalten, solange jede mindestens 9,5 rem breit ist; bei großer Schrift oder sehr
    // schmalem Handy stehen die Karten untereinander (rem wächst mit der Textgröße).
    <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3">
      <section
        aria-labelledby="goal-title"
        className={cx(
          'rounded-card border bg-surface p-4 sm:p-5',
          progress.reached ? 'border-success/50' : 'border-border',
        )}
      >
        <div className="flex items-center gap-2">
          <Target
            aria-hidden="true"
            className={cx('size-5 shrink-0', progress.reached ? 'text-success' : 'text-accent')}
          />
          <h2 id="goal-title" className="font-semibold">
            {t('start.goalTitle')}
          </h2>
        </div>
        <p className="mt-3 text-xl font-semibold sm:text-2xl">
          {t('start.goalValue', {
            done: Math.min(progress.done, progress.goal),
            goal: progress.goal,
          })}
        </p>
        <ProgressBar
          className="mt-3"
          value={progress.ratio * 100}
          tone={progress.reached ? 'success' : 'accent'}
          label={t('start.goalTitle')}
          valueText={t('start.goalValue', { done: progress.done, goal: progress.goal })}
        />
        {progress.reached ? (
          <p className="mt-2 text-sm text-success">{t('start.goalReached')}</p>
        ) : null}
      </section>
      <section
        aria-labelledby="streak-title"
        className="rounded-card border border-border bg-surface p-4 sm:p-5"
      >
        <div className="flex items-center gap-2">
          <Flame aria-hidden="true" className="size-5 shrink-0 text-warning" />
          <h2 id="streak-title" className="font-semibold">
            {t('start.streakTitle')}
          </h2>
        </div>
        <p className="mt-3 text-xl font-semibold sm:text-2xl">
          {streak.days === 0
            ? '0'
            : streak.days === 1
              ? t('start.streakOne')
              : t('start.streakDays', { value: streak.days })}
        </p>
        <WeekStrip week={today.week} />
        {streak.days === 0 || !streak.activeToday ? (
          <p className="mt-3 text-sm text-muted">
            {streak.days === 0 ? t('start.streakNone') : t('start.streakKeep')}
          </p>
        ) : null}
      </section>
    </div>
  );
}

/** Aufklappbarer Block: für Neue offen, für Wiederkehrende zu (sie kennen ihn schon). */
function Foldout({
  id,
  title,
  open,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open} className="group mb-6 rounded-card border border-border bg-surface">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

export function StartPage() {
  const standalone = isStandalone(useMediaQuery('(display-mode: standalone)'));
  // Wer schon ein paar Lektionen gemacht hat, kennt die Erklärungen: dann eingeklappt.
  const recent = useRecentLessons(3);
  const newcomer = (recent?.length ?? 0) < 3;

  return (
    <>
      <PageHeader title={t('start.title')} intro={t('start.intro')} search />

      <ContinueCard />
      <TrainingCard />
      <DailyCards />

      <nav aria-label={t('start.quickLinks')} className="@container mb-10">
        <ul className="grid grid-cols-1 gap-2 @min-[18rem]:grid-cols-2 @min-[36rem]:grid-cols-4">
          {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-14 items-center gap-2 rounded-control border border-border bg-surface px-3 text-sm font-medium hover:bg-surface-2"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />
                {t(label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {recent ? (
        <>
          <Foldout id="principles-title" title={t('start.principlesTitle')} open={newcomer}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {PRINCIPLES.map(({ key, icon: Icon }) => (
                <li key={key} className="rounded-control bg-surface-2 p-4">
                  <div className="mb-2 inline-flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <h3 className="font-semibold">
                    {t(`start.principles.${key}.title` as StringKey)}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {t(`start.principles.${key}.text` as StringKey)}
                  </p>
                </li>
              ))}
            </ul>
          </Foldout>

          {standalone ? (
            <Notice tone="success" className="mb-8">
              {t('start.installedHint')}
            </Notice>
          ) : (
            <Foldout id="install-title" title={t('start.installTitle')} open={newcomer}>
              <p className="text-sm text-muted">{t('start.installIntro')}</p>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm">
                <li>{t('start.installIphone')}</li>
                <li>{t('start.installMac')}</li>
              </ul>
              <Notice tone="warning" className="mt-4">
                {t('start.installNote')}
              </Notice>
            </Foldout>
          )}
        </>
      ) : null}

      <Link to="/einstellungen" className={buttonClasses('secondary', 'md')}>
        {t('start.settingsCta')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </>
  );
}
