import {
  BookAudio,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  CirclePlay,
  Compass,
  Diamond,
  FastForward,
  ListMusic,
  Lock,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { useEffect, useState, ViewTransition, type CSSProperties } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { SEP, t } from '@/content/i18n';
import { firstUnitOfSection, type CourseState, type UnitState } from '@/learning/courses/progress';
import { SECTION_NUMBERS, type SectionNumber } from '@/learning/courses/types';
import { buttonClasses, KeepNumber, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { wordBasis } from '@/ui/text-fit';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, courseById, jumpTest } from '@/ui/learn/catalog';
import { CourseBadge } from '@/ui/learn/CourseBadge';
import { clearJustPassed, readJustPassed, type JustPassed } from '@/ui/learn/just-passed';
import { LessonDots } from '@/ui/learn/LessonDots';
import { unitMode } from '@/ui/figures/chladni';
import { NodalFigure } from '@/ui/figures/NodalFigure';
import { lessonPath, unitAnchor, unitPath } from '@/ui/learn/paths';
import { sectionName } from '@/ui/learn/sections';
import { useCourseState } from '@/ui/learn/use-learning';
import { JUMP_ID } from '@/learning/courses/jump';
import { areaForCourse, libraryAreaPath } from '@/pages/library/areas';
import { SONGBOOK_PATH } from '@/pages/songbook/paths';

/** „Tonstufen › Dreiklangstöne“ für eine Voraussetzung aus einem anderen Kurs. */
function requirementName(courseId: string, slug: string): string {
  const course = courseById(courseId);
  const unit = course?.units.find((u) => u.slug === slug);
  return course && unit ? `${course.title} › ${unit.title}` : slug;
}

/** Versatz der Lektionen im Pfad (sanfter Zickzack wie ein Weg). */
const PATH_OFFSET = [0, 1, 2, 1];

function BackLink() {
  return (
    <Link
      to="/lernen"
      className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {t('learn.back')}
    </Link>
  );
}

function statusText(unit: UnitState): string {
  const parts = [t(`learn.status.${unit.status}`)];
  if (unit.skipped) parts.push(t('learn.status.skipped'));
  if (unit.isNew) parts.push(t('learn.status.new'));
  return parts.join(SEP);
}

/**
 * Wegpunkt einer Einheit im Lernpfad: eine kleine Platte mit der Klangfigur der Einheit. Von
 * der ersten bis zur letzten Einheit werden die Figuren reicher. Rein visuell; der Status
 * steht als Text daneben.
 */
function UnitNode({
  unit,
  total,
  current,
  settle,
}: {
  unit: UnitState;
  total: number;
  current: boolean;
  /** Diese Einheit wurde gerade abgeschlossen: Das Abzeichen springt einmal ein. */
  settle: boolean;
}) {
  const locked = unit.status === 'locked';
  return (
    <span
      aria-hidden="true"
      className={cx(
        // Bei sehr wenig Platz (große Schrift auf kleinem Handy) bekommt der Text den Vorrang.
        'relative z-[1] mt-2 flex size-12 shrink-0 items-center justify-center rounded-full sm:mt-3 @max-[16rem]:hidden',
        unit.status === 'gold' &&
          'bg-accent-soft text-accent shadow-[inset_0_0_0_1.5px_var(--accent)]',
        unit.status === 'completed' &&
          'bg-success-soft text-success shadow-[inset_0_0_0_1.5px_var(--success)]',
        unit.status === 'open' &&
          (current
            ? 'bg-plate text-sand shadow-[inset_0_0_0_2px_var(--accent),0_0_0_4px_var(--accent-soft)]'
            : 'bg-plate text-sand shadow-[inset_0_0_0_1px_var(--plate-edge)]'),
        locked && 'bg-surface text-muted/45 shadow-[inset_0_0_0_1px_var(--border)]',
      )}
    >
      <NodalFigure mode={unitMode(unit.index, total)} grain className="size-10" />
      {unit.status === 'gold' || unit.status === 'completed' ? (
        <span
          className={cx(
            'absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full shadow-[0_0_0_2px_var(--canvas)]',
            unit.status === 'gold' ? 'bg-accent text-accent-fg' : 'bg-success text-canvas',
            settle && 'path-settle',
          )}
        >
          {unit.status === 'gold' ? (
            <Star className="size-3" fill="currentColor" />
          ) : (
            <Check className="size-3" strokeWidth={3.5} />
          )}
        </span>
      ) : null}
    </span>
  );
}

function LessonPathList({
  courseId,
  unit,
  nextId,
  passedId,
  returning,
}: {
  courseId: string;
  unit: UnitState;
  /** Die nächste Lektion im Kurs: Hier zeigt die Sprechblase „Hier geht’s weiter“ hin. */
  nextId: string | undefined;
  /** Gerade bestanden: Ihr Wegpunkt springt einmal ein. */
  passedId: string | undefined;
  /** Zurück aus einer bestandenen Lektion: Die Sprechblase kommt erst nach dem Wegpunkt. */
  returning: boolean;
}) {
  return (
    // Container-Abfragen rechnen in rem und wachsen deshalb mit der Textgröße mit: Auf schmalen
    // Handys und bei großer Schrift wird der Zickzack flacher, „Wiederholen“ zum Symbol, und der
    // Knopf rutscht notfalls unter den Titel, statt ihn zu überdecken.
    <ol className="@container mt-4 flex flex-col gap-2" aria-label={t('learn.lessons')}>
      {unit.lessons.map((lesson, i) => {
        const milestone = lesson.kind === 'milestone';
        const Icon =
          lesson.status === 'passed'
            ? CircleCheck
            : lesson.status === 'locked'
              ? Lock
              : milestone
                ? Diamond
                : CirclePlay;
        const offset = PATH_OFFSET[i % PATH_OFFSET.length] ?? 0;
        const open = lesson.status === 'open';
        const next = lesson.id === nextId;
        return (
          <li
            key={lesson.id}
            data-next-lesson={next ? '' : undefined}
            className={cx(
              // Oben bündig: Der Wegpunkt steht neben Titel und Stand (zusammen so hoch wie er);
              // rutscht der Knopf bei großer Schrift darunter, bleibt der Punkt beim Titel.
              'flex items-start gap-3 ps-[calc(var(--path-offset)*0.5rem)] @min-[30rem]:ps-[calc(var(--path-offset)*1.25rem)]',
              next && 'relative mt-8 scroll-my-24',
            )}
            style={
              {
                '--path-offset': offset,
                '--marker-delay': returning ? '700ms' : '220ms',
              } as CSSProperties
            }
          >
            {next ? (
              // Wie ein Wegweiser über dem Wegpunkt, links bündig mit ihm, damit er nie über den
              // Rand ragt. Er hängt an der Zeile, nicht am Wegpunkt: Wird die Zeile bei großer
              // Schrift höher als der Punkt, schwebt er sonst über dem Titel daneben. Platz
              // dafür hält der Abstand über der Zeile frei (mt-8).
              <span className="path-marker absolute start-[calc(var(--path-offset)*0.5rem)] bottom-full mb-2.5 rounded-lg bg-accent px-2.5 py-1 text-xs font-bold whitespace-nowrap text-accent-fg shadow-[0_6px_14px_-6px_var(--floor)] @min-[30rem]:start-[calc(var(--path-offset)*1.25rem)]">
                {t('learn.nextHere')}
                <span
                  aria-hidden="true"
                  className="absolute top-full left-[calc(1.25rem-0.3125rem)] size-2.5 -translate-y-1/2 rotate-45 bg-accent"
                />
              </span>
            ) : null}
            <span
              className={cx(
                'relative flex size-10 shrink-0 items-center justify-center rounded-full border-2',
                lesson.status === 'passed' && 'border-success bg-success-soft text-success',
                open && 'border-accent bg-accent text-accent-fg',
                lesson.status === 'locked' && 'border-border bg-surface-2 text-muted',
                lesson.id === passedId && lesson.status === 'passed' && 'path-settle',
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
              <span
                className="min-w-0 flex-1"
                // So breit wie das längste Wort des Titels: Passt das neben den Knopf, bleibt
                // alles in einer Zeile, sonst rutscht der Knopf darunter (nie mitten ins Wort).
                style={{ flexBasis: wordBasis(lesson.title) }}
              >
                <span
                  className={cx(
                    'block font-medium hyphenate',
                    lesson.status === 'locked' && 'text-muted',
                  )}
                >
                  <KeepNumber>{lesson.title}</KeepNumber>
                </span>
                <span className="block text-xs text-muted">
                  {lesson.status === 'locked'
                    ? t('learn.lessonLocked')
                    : t(`learn.status.${lesson.status}`)}
                </span>
              </span>
              {lesson.status !== 'locked' ? (
                <Link
                  to={lessonPath(courseId, unit.unit.slug, lesson.id)}
                  className={cx(
                    buttonClasses(open ? 'primary' : 'ghost', 'sm'),
                    'ms-auto shrink-0',
                    !open && '@max-[19rem]:px-2.5',
                  )}
                  aria-label={`${lesson.title}: ${
                    open ? t('learn.startLesson') : t('learn.repeatLesson')
                  }`}
                >
                  {open ? (
                    t('learn.startLesson')
                  ) : (
                    <>
                      <RotateCcw aria-hidden="true" className="size-4 @min-[19rem]:hidden" />
                      <span className="sr-only @min-[19rem]:not-sr-only">
                        {t('learn.repeatLesson')}
                      </span>
                    </>
                  )}
                </Link>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function UnitCard({
  state,
  unit,
  number,
  total,
  justPassed,
}: {
  state: CourseState;
  unit: UnitState;
  number: number;
  total: number;
  justPassed: JustPassed | null;
}) {
  const courseId = state.course.id;
  const current = state.current;
  const ahead = current !== null && unit.index > current && unit.status === 'locked';
  const test = ahead ? jumpTest(state.course, current, unit.index) : null;
  const highlighted = unit.index === current || unit.isNew;
  const locked = unit.status === 'locked';
  const nextId =
    unit.index === current ? unit.lessons.find((l) => l.status === 'open')?.id : undefined;
  const passedHere = justPassed?.unitSlug === unit.unit.slug ? justPassed.lessonId : undefined;
  const settle =
    passedHere !== undefined && (unit.status === 'completed' || unit.status === 'gold');

  return (
    <li id={unitAnchor(unit.unit.slug)} className="flex scroll-mt-6 gap-3 sm:gap-4">
      <UnitNode unit={unit} total={total} current={unit.index === current} settle={settle} />
      <details
        open={highlighted}
        className={cx(
          'group min-w-0 flex-1 rounded-card transition-colors duration-150 open:bg-surface',
          highlighted && !locked && 'open:shadow-[inset_0_0_0_1px_var(--accent-soft)]',
        )}
      >
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-card px-3 py-3 transition-colors duration-150 group-not-open:hover:bg-surface/60 sm:px-4 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span
              className={cx(
                'block text-[1.0625rem] leading-snug hyphenate',
                locked ? 'font-medium text-muted' : 'font-bold',
              )}
            >
              {unit.unit.title}
            </span>
            <span className="mt-0.5 block text-sm text-muted">
              {t('learn.unit', { number })} · {statusText(unit)}
            </span>
            {locked ? null : <LessonDots lessons={unit.lessons} className="mt-1.5" />}
          </span>
          {unit.isNew ? (
            <Sparkles aria-hidden="true" className="size-5 shrink-0 text-accent" />
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-border px-3 pt-4 pb-5 sm:px-4">
          <p className="hyphenate text-muted">{unit.unit.summary}</p>
          {unit.missing.length > 0 ? (
            <Notice tone="info" className="mt-3">
              {unit.missing.length > 1 ? (
                <>
                  {t('learn.requiresLeadMany')}
                  <ul className="mt-1.5 list-disc pl-5">
                    {unit.missing.map((ref) => (
                      <li key={`${ref.course}.${ref.unit}`}>
                        <Link
                          to={unitPath(ref.course, ref.unit)}
                          className="block py-0.5 font-medium hyphenate underline underline-offset-2"
                        >
                          {requirementName(ref.course, ref.unit)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                unit.missing.map((ref) => (
                  <span key={`${ref.course}.${ref.unit}`}>
                    {t('learn.requiresLead')}{' '}
                    <Link
                      to={unitPath(ref.course, ref.unit)}
                      className="font-medium hyphenate underline underline-offset-2"
                    >
                      {requirementName(ref.course, ref.unit)}
                    </Link>
                  </span>
                ))
              )}
              <span className="mt-2 block">
                {t('learn.requiresPlacement')}{' '}
                <Link to="/lernen/einstufung" className="font-medium underline underline-offset-2">
                  {t('placement.cardLink')}
                </Link>
              </span>
            </Notice>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={unitPath(courseId, unit.unit.slug)}
              className={buttonClasses('secondary', 'sm')}
            >
              <BookOpen aria-hidden="true" className="size-4" />
              {t('learn.booklet')}
            </Link>
            {test ? (
              <Link
                to={lessonPath(courseId, unit.unit.slug, JUMP_ID)}
                className={buttonClasses('ghost', 'sm')}
              >
                <FastForward aria-hidden="true" className="size-4" />
                {t('learn.jump')}
              </Link>
            ) : null}
          </div>
          {test ? (
            <p className="mt-2 text-sm text-muted">
              {t('learn.jumpHint', { count: test.questions })}
            </p>
          ) : null}
          <LessonPathList
            courseId={courseId}
            unit={unit}
            nextId={nextId}
            passedId={passedHere}
            returning={justPassed !== null}
          />
        </div>
      </details>
    </li>
  );
}

function SectionBlock({
  state,
  section,
  justPassed,
}: {
  state: CourseState;
  section: SectionNumber;
  justPassed: JustPassed | null;
}) {
  const units = state.units.filter((u) => u.unit.section === section);
  if (units.length === 0) return null;
  const all = availableUnits(state.course);
  const first = firstUnitOfSection(all, section);
  const firstUnit = all[first];
  const canSkip = state.current !== null && first > state.current && firstUnit !== undefined;
  const headingId = `section-${String(section)}`;

  return (
    <section aria-labelledby={headingId} className="@container mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={headingId} className="text-xl font-bold tracking-tight">
            {sectionName(section)}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{t('learn.sectionOf', { number: section })}</p>
        </div>
        {canSkip ? (
          <Link
            to={lessonPath(state.course.id, firstUnit.slug, JUMP_ID)}
            className={buttonClasses('ghost', 'sm')}
          >
            <FastForward aria-hidden="true" className="size-4" />
            {t('learn.jumpSection')}
          </Link>
        ) : null}
      </div>
      <ol className="relative flex flex-col gap-2 before:absolute before:top-8 before:bottom-8 before:left-6 before:w-px before:-translate-x-1/2 before:bg-border-strong/50 @max-[16rem]:before:hidden">
        {units.map((unit) => (
          <UnitCard
            key={unit.id}
            state={state}
            unit={unit}
            number={unit.index + 1}
            total={state.units.length}
            justPassed={justPassed}
          />
        ))}
      </ol>
    </section>
  );
}

/** Lernpfad eines Kurses: Abschnitte, Einheiten, Lektionen, Springen. */
export function CoursePage() {
  const { courseId = '' } = useParams();
  const course = courseById(courseId);
  const state = useCourseState(course);
  const { hash } = useLocation();
  const currentSlug = state?.current != null ? state.units[state.current]?.unit.slug : undefined;
  const target = hash.length > 1 ? hash.slice(1) : currentSlug ? unitAnchor(currentSlug) : null;
  const loaded = state !== undefined;
  // Zurück aus einer bestandenen Lektion? Einmal lesen, nach dem ersten Anzeigen vergessen.
  const [justPassed] = useState(() => readJustPassed(courseId));
  useEffect(() => {
    clearJustPassed();
  }, []);

  // Zur gewünschten bzw. aktuellen Einheit scrollen (nach dem Seitenwechsel-Scroll des Layouts),
  // mit der nächsten Lektion möglichst in der Mitte. Ganz am Anfang bleibt der Kopf im Bild.
  useEffect(() => {
    if (!loaded || !target) return;
    if (hash.length <= 1 && state.current === 0 && justPassed === null) return;
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(target);
      if (el instanceof HTMLElement) {
        el.querySelector('details')?.setAttribute('open', '');
        const next = hash.length <= 1 ? el.querySelector('[data-next-lesson]') : null;
        if (next) next.scrollIntoView({ block: 'center', behavior: 'auto' });
        else el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    });
    return () => cancelAnimationFrame(frame);
    // Nur beim ersten Anzeigen, nicht nach jedem Fortschritt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, target]);

  if (!course) {
    return (
      <>
        <BackLink />
        <PageHeader title={t('learn.title')} />
        <Notice tone="warning">{t('learn.courseNotFound')}</Notice>
      </>
    );
  }

  const total = state?.units.length ?? 0;
  const placement = state?.current != null && jumpTest(course, 0, 1);
  // Alles Hörbare dieses Kurses in der Klangbibliothek (D-136).
  const libraryAreaOf = areaForCourse(course.id);
  // Lieder nach Gehör spielen: das Liederbuch gehört zum Kurs „Nach Gehör spielen“ (D-139).
  const songbook = course.id === 'by-ear';
  return (
    <>
      <BackLink />
      <PageHeader
        title={course.title}
        titleTransition={`kurs-titel-${course.id}`}
        intro={course.description}
        actions={
          placement || libraryAreaOf || songbook ? (
            <>
              {placement ? (
                <Link to="/lernen/einstufung" className={buttonClasses('ghost', 'sm')}>
                  <Compass aria-hidden="true" className="size-4" />
                  {t('learn.placementLink')}
                </Link>
              ) : null}
              {libraryAreaOf ? (
                <Link to={libraryAreaPath(libraryAreaOf)} className={buttonClasses('ghost', 'sm')}>
                  <BookAudio aria-hidden="true" className="size-4" />
                  {t('library.courseAction')}
                </Link>
              ) : null}
              {songbook ? (
                <Link to={SONGBOOK_PATH} className={buttonClasses('ghost', 'sm')}>
                  <ListMusic aria-hidden="true" className="size-4" />
                  {t('songbook.title')}
                </Link>
              ) : null}
            </>
          ) : null
        }
      />
      {state ? (
        <>
          <div className="mb-10 flex flex-wrap items-center gap-4 border-y border-border py-5">
            <ViewTransition name={`kurs-abzeichen-${course.id}`} share="morph" default="none">
              <CourseBadge
                courseId={course.id}
                ratio={total > 0 ? state.completedCount / total : 0}
                done={state.current === null}
                size="lg"
              />
            </ViewTransition>
            {/* Wird es neben dem Abzeichen zu eng (große Schrift), rutscht der Text darunter. */}
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-semibold tabular-nums">
                {state.current === null
                  ? t('learn.courseDone')
                  : t('learn.progress', { done: state.completedCount, total })}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {state.current === null
                  ? t('learn.progress', { done: state.completedCount, total })
                  : `${t('learn.sectionOf', { number: state.section })}${SEP}${sectionName(state.section)}`}
              </p>
              <ProgressBar
                className="mt-3"
                value={state.completedCount}
                max={total}
                tone={state.current === null ? 'success' : 'accent'}
                label={t('learn.progress', { done: state.completedCount, total })}
              />
            </div>
          </div>
          {SECTION_NUMBERS.map((section) => (
            <SectionBlock key={section} state={state} section={section} justPassed={justPassed} />
          ))}
          {state.units.some((u) => !u.unit.exam) ? (
            <p className="text-sm text-muted">{t('learn.goldHint')}</p>
          ) : null}
        </>
      ) : (
        <PageFallback />
      )}
    </>
  );
}
