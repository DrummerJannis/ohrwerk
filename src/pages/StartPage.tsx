import {
  ArrowRight,
  AudioLines,
  BookOpen,
  ChartColumn,
  Dumbbell,
  Ear,
  CalendarCheck,
  Flame,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Play,
  Repeat2,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { t, type StringKey } from '@/content/i18n';
import { db } from '@/data/db';
import { isDue } from '@/learning/srs/srs';
import { goalProgress } from '@/learning/streak';
import { useSettings } from '@/state/settings-store';
import { buttonClasses, Card, Notice, ProgressBar } from '@/ui/components';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, courseById, unitLessons } from '@/ui/learn/catalog';
import { lessonPath, unitPath } from '@/ui/learn/paths';
import { useRecommendation, useToday } from '@/ui/learn/use-learning';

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

const QUICK_LINKS: { to: string; label: StringKey; icon: LucideIcon }[] = [
  { to: '/ueben', label: 'start.practiceLink', icon: Dumbbell },
  { to: '/statistik', label: 'start.statsLink', icon: ChartColumn },
  { to: '/lernen', label: 'start.coursesLink', icon: GraduationCap },
  { to: '/sound-check', label: 'start.soundCheckLink', icon: AudioLines },
];

function ContinueCard() {
  const data = useRecommendation();
  if (!data) return <div className="min-h-48" aria-hidden="true" />;
  const rec = data.recommendation;
  if (!rec) {
    return (
      <Notice tone="success" className="mb-6">
        {t('start.allDone')}
      </Notice>
    );
  }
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

  return (
    <section
      aria-labelledby="continue-title"
      className="mb-6 rounded-card border border-accent/40 bg-surface p-5 shadow-card sm:p-6"
    >
      <p className="text-sm font-medium text-accent">{course.title}</p>
      <h2 id="continue-title" className="mt-1 text-xl font-semibold">
        {title}
      </h2>
      {rec.reason === 'catchUp' ? (
        <p className="mt-1 text-sm text-muted">{t('start.continueCatchUpHint')}</p>
      ) : null}
      <p className="mt-3">
        {t('start.continueUnit', { number: rec.unitIndex + 1, title: unit.title })}
      </p>
      <p className="text-sm text-muted">{t('start.continueLesson', { title: lesson.title })}</p>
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
  const stats = useLiveQuery(async () => {
    const now = Date.now();
    const cards = await db.cards.toArray();
    const active = cards.filter((c) => !c.paused);
    return { total: active.length, due: active.filter((c) => isDue(c, now)).length };
  }, []);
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

function DailyCards() {
  const today = useToday();
  const goal = useSettings((s) => s.dailyGoal);
  if (!today) return <div className="mb-6 min-h-32" aria-hidden="true" />;
  const progress = goalProgress(today.today.lessons, goal);
  const streak = today.streak;
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2">
      <section
        aria-labelledby="goal-title"
        className="rounded-card border border-border bg-surface p-5"
      >
        <div className="flex items-center gap-2">
          <Target aria-hidden="true" className="size-5 text-accent" />
          <h2 id="goal-title" className="font-semibold">
            {t('start.goalTitle')}
          </h2>
        </div>
        <p className="mt-3 text-2xl font-semibold">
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
        className="rounded-card border border-border bg-surface p-5"
      >
        <div className="flex items-center gap-2">
          <Flame aria-hidden="true" className="size-5 text-warning" />
          <h2 id="streak-title" className="font-semibold">
            {t('start.streakTitle')}
          </h2>
        </div>
        <p className="mt-3 text-2xl font-semibold">
          {streak.days === 0
            ? '0'
            : streak.days === 1
              ? t('start.streakOne')
              : t('start.streakDays', { value: streak.days })}
        </p>
        <p className="mt-2 text-sm text-muted">
          {streak.days === 0
            ? t('start.streakNone')
            : streak.activeToday
              ? null
              : t('start.streakKeep')}
        </p>
      </section>
    </div>
  );
}

export function StartPage() {
  const standalone = isStandalone(useMediaQuery('(display-mode: standalone)'));

  return (
    <>
      <PageHeader title={t('start.title')} intro={t('start.intro')} />

      <ContinueCard />
      <TrainingCard />
      <DailyCards />

      <nav aria-label={t('start.quickLinks')} className="mb-10">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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

      <section aria-labelledby="principles-title" className="mb-8">
        <h2 id="principles-title" className="mb-4 text-lg font-semibold">
          {t('start.principlesTitle')}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRINCIPLES.map(({ key, icon: Icon }) => (
            <li key={key} className="rounded-card border border-border bg-surface p-5">
              <div className="mb-3 inline-flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="font-semibold">{t(`start.principles.${key}.title` as StringKey)}</h3>
              <p className="mt-1 text-sm text-muted">
                {t(`start.principles.${key}.text` as StringKey)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {standalone ? (
        <Notice tone="success" className="mb-8">
          {t('start.installedHint')}
        </Notice>
      ) : (
        <Card
          title={t('start.installTitle')}
          description={t('start.installIntro')}
          className="mb-8"
        >
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
            <li>{t('start.installIphone')}</li>
            <li>{t('start.installMac')}</li>
          </ul>
          <Notice tone="warning" className="mt-4">
            {t('start.installNote')}
          </Notice>
        </Card>
      )}

      <Link to="/einstellungen" className={buttonClasses('secondary', 'md')}>
        {t('start.settingsCta')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </>
  );
}
