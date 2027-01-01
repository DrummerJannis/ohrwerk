import {
  ArrowRight,
  AudioLines,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Music,
  Play,
  Trophy,
  type LucideIcon,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SEP, t, type StringKey } from '@/content/i18n';
import { plannedMinutes } from '@/learning/daily';
import { JUMP_ID } from '@/learning/courses/jump';
import type { CourseState } from '@/learning/courses/progress';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { whyNoRecommendation } from '@/learning/courses/recommend';
import { goalProgress, previousDay } from '@/learning/streak';
import { SONGBOOK_PATH, trainerPath } from '@/pages/songbook/paths';
import { useSongRefresh } from '@/pages/songbook/song-refresh';
import { useSettings } from '@/state/settings-store';
import { Button, buttonClasses, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { hash32, keyMode, pathMode } from '@/ui/figures/chladni';
import { NodalFigure } from '@/ui/figures/NodalFigure';
import { PlateDial } from '@/ui/figures/PlateDial';
import { SoundPlate } from '@/ui/figures/SoundPlate';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { PageHeader } from '@/ui/layout/PageHeader';
import { BackupBlock } from '@/ui/learn/BackupBlock';
import { availableUnits, courseById, unitLessons } from '@/ui/learn/catalog';
import { CourseBadge } from '@/ui/learn/CourseBadge';
import { buildDailyTraining, loadDailySource } from '@/ui/learn/daily-data';
import { EarDayBlock } from '@/ui/learn/EarDayBlock';
import { courseIcon } from '@/ui/learn/course-icons';
import { LessonDots } from '@/ui/learn/LessonDots';
import { lessonPath, unitPath } from '@/ui/learn/paths';
import { useRecentLessons, useRecommendation, useToday } from '@/ui/learn/use-learning';
import { WeekPlates } from '@/ui/learn/WeekPlates';
import { relativeDay } from '@/ui/stats/format';
import type { LessonLocationState } from '@/pages/learn/LessonPage';
import { resumePoint, type UnfinishedPlace, type UnfinishedSession } from '@/ui/session/unfinished';
import { useUnfinished } from '@/ui/session/use-unfinished';

const PRINCIPLES: {
  key: 'context' | 'contrast' | 'spacing' | 'speed' | 'mistakes' | 'sleep' | 'everyday' | 'passive';
}[] = [
  { key: 'context' },
  { key: 'contrast' },
  { key: 'spacing' },
  { key: 'speed' },
  { key: 'mistakes' },
  { key: 'sleep' },
  { key: 'everyday' },
  { key: 'passive' },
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
      <Notice tone="success" className="my-5">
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
    <Notice tone={why.kind === 'coreDone' ? 'success' : 'info'} className="my-5">
      <p>{text}</p>
      <Link to="/lernen" className="mt-2 inline-block font-medium text-accent hover:underline">
        {t('start.toCourses')}
      </Link>
    </Notice>
  );
}

interface UnfinishedLesson {
  record: UnfinishedSession;
  place: UnfinishedPlace;
  course: CourseDef;
  unit: UnitDef;
  index: number;
  lessonTitle: string;
}

/** Die unterbrochene Lektion im Kurs wiederfinden; null, wenn es sie so nicht mehr gibt. */
function locateLesson(record: UnfinishedSession): UnfinishedLesson | null {
  const place = record.place;
  const course = place ? courseById(place.courseId) : undefined;
  if (!place || !course) return null;
  const units = availableUnits(course);
  const index = units.findIndex((u) => u.slug === place.unitSlug);
  const unit = units[index];
  const lessonTitle =
    place.lessonId === JUMP_ID
      ? t('lesson.jump')
      : unitLessons(course, index).find((l) => l.id === place.lessonId)?.title;
  return unit && lessonTitle ? { record, place, course, unit, index, lessonTitle } : null;
}

/**
 * Eine unterbrochene Lektion (D-163): Wer unterwegs aus der App musste, macht hier an derselben
 * Stelle weiter. Steht vor dem Vorschlag, bis sie beendet oder verworfen ist.
 */
function UnfinishedLessonBlock({
  lesson: { record, place, course, unit, index, lessonTitle },
  onDiscard,
}: {
  lesson: UnfinishedLesson;
  onDiscard: () => void;
}) {
  const point = resumePoint(record);
  const state: LessonLocationState = { resume: true };

  return (
    <section aria-labelledby="continue-title" className="py-5 sm:py-6" data-unfinished="lesson">
      <div className="flex items-start gap-4">
        <CourseBadge courseId={course.id} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 id="continue-title" className="text-lg font-semibold">
            {t('resume.startTitle')}
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-muted">{course.title}</p>
          <p className="mt-3 font-semibold">
            {t('start.continueUnit', { number: index + 1, title: unit.title })}
          </p>
          <p className="text-sm text-muted">{t('start.continueLesson', { title: lessonTitle })}</p>
          <p className="mt-3 text-sm text-muted">
            {point.complete
              ? t('resume.startComplete')
              : t('resume.startProgress', { answered: point.answered, total: point.total })}
          </p>
          <ProgressBar
            className="mt-2 max-w-60"
            value={point.answered}
            max={Math.max(1, point.total)}
            label={t('session.progressLabel')}
            valueText={t('session.progressValue', { done: point.answered, total: point.total })}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          to={lessonPath(course.id, unit.slug, place.lessonId)}
          state={state}
          className={buttonClasses('primary', 'lg')}
        >
          <Play aria-hidden="true" className="size-5" />
          {point.complete ? t('resume.showResult') : t('resume.go')}
        </Link>
        <Button variant="ghost" size="lg" icon={<X className="text-muted" />} onClick={onDiscard}>
          {t('resume.discard')}
        </Button>
      </div>
    </section>
  );
}

function ContinueBlock() {
  const data = useRecommendation();
  const [unfinished, discard] = useUnfinished('lesson');
  if (!data) return <div className="min-h-40" aria-hidden="true" />;
  // Lässt sich die unterbrochene Lektion nicht mehr zuordnen, bleibt es beim Vorschlag.
  const interrupted = unfinished ? locateLesson(unfinished) : null;
  if (interrupted) {
    return <UnfinishedLessonBlock lesson={interrupted} onDiscard={discard} />;
  }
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

  return (
    <section
      aria-labelledby="continue-title"
      className="rounded-[1.5rem] bg-surface sand p-4 sm:p-5"
    >
      <div className="flex items-start gap-4">
        <CourseBadge courseId={course.id} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 id="continue-title" className="text-lg font-semibold">
            {title}
          </h2>
          {rec.reason === 'catchUp' ? (
            <p className="mt-1 text-sm text-muted">{t('start.continueCatchUpHint')}</p>
          ) : (
            <p className="mt-0.5 text-sm font-semibold text-muted">{course.title}</p>
          )}
          <p className="mt-3 font-semibold">
            {t('start.continueUnit', { number: rec.unitIndex + 1, title: unit.title })}
          </p>
          <p className="text-sm text-muted">{t('start.continueLesson', { title: lesson.title })}</p>
          {unitState ? <LessonDots lessons={unitState.lessons} className="mt-2" /> : null}
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          to={lessonPath(course.id, unit.slug, lesson.id)}
          className={buttonClasses('primary', 'lg')}
        >
          <Play aria-hidden="true" className="size-5" />
          {t('start.startLesson')}
        </Link>
        <Link to={unitPath(course.id, unit.slug)} className={buttonClasses('ghost', 'lg')}>
          <BookOpen aria-hidden="true" className="size-5" />
          {t('learn.booklet')}
        </Link>
      </div>
    </section>
  );
}

/**
 * Platte und Text eines Startblocks nebeneinander. Bleibt daneben zu wenig Platz für ein langes
 * Wort (kleines Handy, große Schrift; in rem gemessen), steht die Platte darüber, statt dass
 * „Tagestraining“ oder „auffrischen“ mitten im Wort umbrechen.
 */
const BLOCK_ROW = 'flex min-w-0 items-start gap-4 @max-[14rem]:flex-col @max-[14rem]:gap-3';

function TrainingBlock() {
  // Heute unterbrochen (D-163): weitermachen statt neu beginnen.
  const [unfinished] = useUnfinished('daily');
  const point = unfinished ? resumePoint(unfinished) : null;
  const minutes = useSettings((s) => s.dailyMinutes);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const singing = useSettings((s) => s.singInDaily);
  const excludedCourses = useSettings((s) => s.dailyExcludedCourses);
  const excludedTopics = useSettings((s) => s.dailyExcludedTopics);
  // Am neuen Tag (auch nach einer Nacht im Hintergrund) neu zählen, was fällig ist.
  const day = useDayKey();
  // Dieselbe Planung wie im Tagestraining: Fragen und Dauer stimmen mit dem Training überein,
  // auch wenn es noch zu wenige Karten für die eingestellte Länge gibt (D-138).
  const stats = useLiveQuery(async () => {
    const now = Date.now();
    const training = buildDailyTraining(await loadDailySource(now), {
      minutes,
      defaultVoice,
      singing,
      now,
      seed: 1,
      excludedCourses,
      excludedTopics,
    });
    return {
      total: training.cards,
      due: training.plan.dueTotal,
      questions: training.plan.questions,
      minutes: plannedMinutes(training.plan),
    };
  }, [day, minutes, defaultVoice, singing, excludedCourses, excludedTopics]);
  if (!stats) return <div className="min-h-24" aria-hidden="true" />;
  if (stats.total === 0 && !point) return null;
  return (
    <section
      aria-labelledby="training-title"
      className="@container flex flex-col gap-4 rounded-[1.5rem] bg-surface sand p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      {...(point ? { 'data-unfinished': 'daily' } : {})}
    >
      <div className={BLOCK_ROW}>
        <div className="min-w-0">
          <h2 id="training-title" className="text-lg font-semibold">
            {t('daily.title')}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{t('daily.cardIntro')}</p>
          {point ? (
            <p className="mt-2 text-sm font-semibold text-accent">
              {point.complete
                ? t('resume.startComplete')
                : t('resume.startDaily', { next: point.next, total: point.total })}
            </p>
          ) : (
            <p className="mt-2 text-sm">
              <span className={stats.due > 0 ? 'font-semibold text-accent' : 'text-muted'}>
                {stats.due === 0
                  ? t('daily.dueNone')
                  : stats.due === 1
                    ? t('daily.dueOne')
                    : t('daily.due', { count: stats.due })}
              </span>
              <span className="text-muted">
                {SEP}
                {stats.questions === 1
                  ? t('daily.questionsOne')
                  : t('daily.questions', { count: stats.questions })}
                {SEP}
                {t('daily.length', { value: stats.minutes })}
              </span>
            </p>
          )}
        </div>
      </div>
      <Link
        to="/training"
        {...(point ? { state: { resume: true } } : {})}
        className={cx(buttonClasses(point ? 'primary' : 'secondary', 'lg'), 'shrink-0')}
      >
        <Play aria-hidden="true" className="size-5" />
        {point?.complete ? t('resume.showResult') : point ? t('resume.go') : t('daily.start')}
      </Link>
    </section>
  );
}

/**
 * Heute: die Platte des Tages. Jeder Tag hat seine eigene Klangfigur; mit jeder Lektion legt
 * sich mehr Sand hinein, beim erreichten Tagesziel ist die Figur vollständig.
 */
/**
 * Lieder auffrischen (D-143): Ist ein auswendiges Lied dran, steht es hier, gleich mit dem Weg ans
 * Klavier. Sonst bleibt die Startseite still.
 */
function SongRefreshBlock() {
  const refresh = useSongRefresh();
  const first = refresh?.due[0];
  if (!refresh || !first) return null;
  const more = refresh.due.length - 1;
  return (
    <section
      aria-labelledby="song-refresh-title"
      className="@container flex flex-col gap-4 rounded-[1.5rem] bg-surface sand p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      data-song-refresh=""
    >
      <div className={BLOCK_ROW}>
        <div className="min-w-0">
          <h2 id="song-refresh-title" className="text-lg font-semibold">
            {t('songbook.refresh.startTitle')}
          </h2>
          <p id="song-refresh-due" className="mt-0.5 text-sm text-pretty text-muted">
            {t('songbook.refresh.startDue', {
              title: first.def.title,
              when: relativeDay(first.lastPlayed, refresh.today),
            })}
          </p>
          {more > 0 ? (
            <Link
              to={SONGBOOK_PATH}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              {more === 1
                ? t('songbook.refresh.startMoreOne')
                : t('songbook.refresh.startMore', { count: more })}
            </Link>
          ) : null}
        </div>
      </div>
      <Link
        to={trainerPath(first.def.id, 'play', first.key)}
        aria-describedby="song-refresh-due"
        className={cx(buttonClasses('secondary', 'lg'), 'shrink-0')}
      >
        <Play aria-hidden="true" className="size-5" />
        {t('songbook.refresh.play')}
      </Link>
    </section>
  );
}

function TodayPlate() {
  const today = useToday();
  const goal = useSettings((s) => s.dailyGoal);
  const day = useDayKey();
  const figure = useMemo(() => keyMode(`tag-${day}`), [day]);
  const seed = useMemo(() => hash32(day), [day]);
  if (!today) return <div className="min-h-52" aria-hidden="true" />;
  const progress = goalProgress(today.today.lessons, goal);
  const streak = today.streak;
  const savedYesterday = streak.protectedDays.includes(previousDay(day));
  return (
    // Die Platte steht neben dem Tagesziel. Bleibt daneben zu wenig Platz für „Lektionen“ (kleines
    // Handy mit großer Schrift; die Abfrage rechnet in rem), rückt das Ziel unter die Platte.
    <section
      aria-labelledby="today-title"
      className="@container rounded-[1.5rem] bg-surface sand p-4 sm:p-5"
    >
      <h2 id="today-title" className="sr-only">
        {t('start.todayTitle')}
      </h2>
      <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-x-4 gap-y-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-x-6 @max-[15rem]:grid-cols-1">
        <div className="relative aspect-square w-full sm:row-span-2 @max-[15rem]:w-[70%]">
          <PlateDial
            value={progress.ratio}
            marks={Array.from({ length: progress.goal }, (_, k) => k / progress.goal)}
            className="absolute inset-0 size-full"
          />
          <div className="absolute inset-[7.5%]">
            <SoundPlate
              figure={figure}
              settled={progress.reached ? 1 : 0.3 + 0.7 * progress.ratio}
              seed={seed}
              boss
            />
          </div>
        </div>
        <div className="min-w-0 sm:self-end">
          <h3 id="goal-title" className="text-sm font-semibold text-muted">
            {t('start.goalTitle')}
          </h3>
          <p className="mt-0.5 text-xl font-bold tabular-nums">
            {t('start.goalValue', {
              done: Math.min(progress.done, progress.goal),
              goal: progress.goal,
            })}
          </p>
          <p className={cx('mt-1 text-xs', progress.reached ? 'text-success' : 'text-muted')}>
            {progress.reached ? t('start.goalReached') : t('start.plateHint')}
          </p>
        </div>
        <div className="col-span-2 min-w-0 border-t-[0.5px] border-[var(--separator)] pt-4 sm:col-span-1 sm:col-start-2 sm:self-start @max-[15rem]:col-span-1">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:justify-start">
            <div>
              <h3 id="streak-title" className="text-sm font-semibold text-muted">
                {t('start.streakTitle')}
              </h3>
              <p className="mt-0.5 text-xl font-bold tabular-nums">
                {streak.days === 0
                  ? '0'
                  : streak.days === 1
                    ? t('start.streakOne')
                    : t('start.streakDays', { value: streak.days })}
              </p>
            </div>
            <WeekPlates week={today.week} className="w-full max-w-56 min-w-44 flex-1" />
          </div>
          {streak.days === 0 || !streak.activeToday ? (
            <p className="mt-2 text-xs text-muted">
              {streak.days === 0 ? t('start.streakNone') : t('start.streakKeep')}
            </p>
          ) : null}
          {streak.days > 0 && (savedYesterday || streak.freezes > 0) ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted">
              <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
              {savedYesterday ? <span>{t('start.streakSaved')}</span> : null}
              {streak.freezes > 0 ? (
                <span>
                  {streak.freezes === 1
                    ? t('dayMoment.freezesOne')
                    : t('dayMoment.freezesMany', { value: streak.freezes })}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
    </section>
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
    <details open={open} className="group rounded-[1.5rem] bg-surface sand px-4 sm:px-5">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="pb-5">{children}</div>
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
      <PageHeader title={t('nav.start')} search />

      <div className="flex flex-col gap-4">
        <TodayPlate />
        <ContinueBlock />
        <TrainingBlock />
        <SongRefreshBlock />
        <div className="rounded-[1.5rem] bg-surface sand px-4 empty:hidden sm:px-5 [&>section]:border-t-0">
          <EarDayBlock />
        </div>
        <div className="rounded-[1.5rem] bg-surface sand px-4 empty:hidden sm:px-5 [&>section]:border-t-0">
          <BackupBlock />
        </div>

        <nav aria-label={t('start.quickLinks')}>
          <ul className="overflow-hidden rounded-[1.5rem] bg-surface sand">
            {QUICK_LINKS.map(({ to, label, icon: Icon }, i) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex min-h-12 items-center gap-3.5 pl-4 transition-colors duration-100 active:bg-surface-2"
                >
                  <Icon aria-hidden="true" className="size-[1.375rem] shrink-0 text-accent" />
                  <span
                    className={cx(
                      'flex min-h-12 flex-1 items-center justify-between gap-3 py-2.5 pr-4',
                      i > 0 && 'border-t-[0.5px] border-[var(--separator)]',
                    )}
                  >
                    {t(label)}
                    <ChevronRight
                      aria-hidden="true"
                      className="size-[1.125rem] shrink-0 text-[var(--tertiary)]"
                      strokeWidth={2.5}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {recent ? (
          <div className="flex flex-col gap-4">
            <Foldout id="principles-title" title={t('start.principlesTitle')} open={newcomer}>
              <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {PRINCIPLES.map(({ key }, index) => (
                  <li key={key} className="flex gap-3">
                    <NodalFigure
                      mode={pathMode(index * 3 + 1)}
                      className="mt-0.5 size-9 shrink-0 text-sand"
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold">
                        {t(`start.principles.${key}.title` as StringKey)}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {t(`start.principles.${key}.text` as StringKey)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Foldout>

            {standalone ? (
              <Notice tone="success" className="mb-6">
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
          </div>
        ) : null}

        <Link to="/einstellungen" className={buttonClasses('ghost', 'md')}>
          {t('start.settingsCta')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </>
  );
}
