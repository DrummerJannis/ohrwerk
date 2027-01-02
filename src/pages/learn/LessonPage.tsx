import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { t } from '@/content/i18n';
import { collectMistakes } from '@/exercises/runner/mistakes';
import type { SessionSpec, SessionSummary } from '@/exercises/runner/session';
import { JUMP_ID, type JumpTestSpec } from '@/learning/courses/jump';
import { MILESTONE_ID } from '@/learning/courses/lessons';
import type { CourseState } from '@/learning/courses/progress';
import { examSessionSpec } from '@/exercises/exam';
import {
  jumpSessionSpec,
  lessonSessionSpec,
  newSeed,
  TEST_VOICES,
} from '@/learning/courses/session-spec';
import { unitId, type CourseDef, type LessonSpec, type UnitDef } from '@/learning/courses/types';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Notice } from '@/ui/components';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { availableUnits, courseById, jumpTest, unitIndex, unitLessons } from '@/ui/learn/catalog';
import { coursePath, lessonPath, unitPath } from '@/ui/learn/paths';
import { dayMoment, saveJumpOutcome, saveLessonOutcome, type DayMoment } from '@/ui/learn/record';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { NO_EXTRAS, summaryExtras, type SummaryExtras } from '@/ui/learn/insights';
import { markJustPassed } from '@/ui/learn/just-passed';
import { useCourseState } from '@/ui/learn/use-learning';
import { ResumeChoice } from '@/ui/session/ResumeChoice';
import { SessionScreen, type FinishedSession } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';
import { useLeaveFocus } from '@/ui/motion/use-navigation';
import {
  discardUnfinished,
  lessonKey,
  readUnfinished,
  type UnfinishedPlace,
  type UnfinishedSession,
} from '@/ui/session/unfinished';
import { ExamLessonRun } from './ExamLessonRun';

type Plan =
  | { kind: 'lesson'; lesson: LessonSpec; spec: SessionSpec }
  | { kind: 'jump'; test: JumpTestSpec; spec: SessionSpec };

interface Outcome {
  summary: SessionSummary;
  unitCompleted: boolean;
  saveFailed: boolean;
  moment: DayMoment | null;
  extras: SummaryExtras;
}

/** Von der Startseite aus „Weitermachen“: ohne Nachfrage an der gespeicherten Stelle weiter. */
export interface LessonLocationState {
  resume?: boolean;
}

function runTitle(plan: Plan, unit: UnitDef): string {
  return plan.kind === 'jump'
    ? `${t('lesson.jump')}\u00a0· ${unit.title}`
    : `${unit.title}\u00a0· ${plan.lesson.title}`;
}

/** Der gespeicherte Stand genau dieser Lektion, wenn sie weitergehen kann (D-163). */
function savedLesson(place: UnfinishedPlace): UnfinishedSession | null {
  const record = readUnfinished('lesson');
  return record?.key === lessonKey(place) ? record : null;
}

function formatSeconds(ms: number): string {
  return (ms / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 });
}

function rulesFor(plan: Plan): string | null {
  const replays = plan.spec.maxReplays ?? 1;
  if (plan.kind === 'jump') {
    return replays > 1 ? t('session.jumpRulesMany', { count: replays }) : t('session.jumpRules');
  }
  const tempo = plan.lesson.tempo
    ? plan.lesson.rtGoalMs !== null
      ? t('session.tempoRules', { value: formatSeconds(plan.lesson.rtGoalMs) })
      : t('session.tempoRulesDefault')
    : null;
  if (plan.lesson.kind === 'milestone') {
    const value = Math.round(plan.lesson.passAt * 100);
    const rules =
      replays > 1
        ? t('session.milestoneRulesMany', { count: replays, value })
        : t('session.milestoneRules', { value });
    // Meilensteine mit Zeitziel nennen beide Regeln.
    return tempo ? `${rules} ${tempo}` : rules;
  }
  return tempo;
}

/** Darf diese Lektion jetzt gestartet werden? */
function planFor(
  course: CourseDef,
  state: CourseState,
  index: number,
  lessonId: string,
  defaultVoice: Parameters<typeof lessonSessionSpec>[1],
): Plan | null {
  const seed = newSeed(Math.random);
  if (lessonId === JUMP_ID) {
    if (state.current === null || index <= state.current) return null;
    const test = jumpTest(course, state.current, index);
    return test ? { kind: 'jump', test, spec: jumpSessionSpec(test, seed) } : null;
  }
  const unitState = state.units[index];
  const lesson = unitLessons(course, index).find((l) => l.id === lessonId);
  const status = unitState?.lessons.find((l) => l.id === lessonId)?.status;
  if (!lesson || !status || status === 'locked') return null;
  const spec = lesson.exam
    ? examSessionSpec(lesson.exam.parts, {
        seed,
        voices: TEST_VOICES,
        conditions: lesson.exam.conditions,
      })
    : lessonSessionSpec(lesson, defaultVoice, seed);
  return { kind: 'lesson', lesson, spec };
}

function LessonRun({
  course,
  units,
  index,
  plan,
  from,
  onRestart,
}: {
  course: CourseDef;
  units: readonly UnitDef[];
  index: number;
  plan: Plan;
  /** Gespeicherter Stand, an dem diese Lektion weitergeht (D-163). */
  from: UnfinishedSession | null;
  onRestart: () => void;
}) {
  const leave = useLeaveFocus(coursePath(course.id));
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const unit = units[index];
  if (!unit) return null;
  if (plan.kind === 'lesson' && plan.lesson.exam) {
    return (
      <ExamLessonRun
        course={course}
        units={units}
        index={index}
        lesson={plan.lesson}
        spec={plan.spec}
        onRestart={onRestart}
      />
    );
  }
  const title = runTitle(plan, unit);
  const place: UnfinishedPlace = {
    courseId: course.id,
    unitSlug: unit.slug,
    lessonId: plan.kind === 'jump' ? JUMP_ID : plan.lesson.id,
  };

  const finish = (finished: FinishedSession) => {
    const { summary, sessionId } = finished;
    // Erst nach dem Speichern: Der Spiegel vergleicht mit früheren Versuchen dieser Lektion.
    const extras = () =>
      summaryExtras(finished, {
        kind: 'lesson',
        unitId: unitId(course.id, unit.slug),
        lessonId: plan.kind === 'jump' ? JUMP_ID : plan.lesson.id,
      }).catch(() => NO_EXTRAS);
    const save =
      plan.kind === 'jump'
        ? saveJumpOutcome({
            course,
            units,
            test: plan.test,
            summary,
            sessionId,
            title: t('lesson.jump'),
          })
        : saveLessonOutcome({ course, unit, lesson: plan.lesson, summary, sessionId });
    void save
      .then(async ({ unitCompleted }) => {
        if (summary.passed && plan.kind === 'lesson') {
          markJustPassed({ courseId: course.id, unitSlug: unit.slug, lessonId: plan.lesson.id });
        }
        const [moment, more] = await Promise.all([
          dayMoment(useSettings.getState().dailyGoal).catch(() => null),
          extras(),
        ]);
        setOutcome({ summary, unitCompleted, saveFailed: false, moment, extras: more });
      })
      .catch(() =>
        setOutcome({
          summary,
          unitCompleted: false,
          saveFailed: true,
          moment: null,
          extras: { ...NO_EXTRAS, mistakes: collectMistakes(finished.state) },
        }),
      );
  };

  if (!outcome) {
    return (
      <AudioGate>
        <SessionScreen
          title={title}
          spec={plan.spec}
          hearing={
            plan.kind === 'lesson' && plan.lesson.hearing.length > 0
              ? { exercise: plan.lesson.exercise, items: plan.lesson.hearing }
              : null
          }
          rules={rulesFor(plan)}
          meta={{
            type: plan.kind === 'jump' ? 'jump' : 'lesson',
            courseId: course.id,
            unitId: unitId(course.id, unit.slug),
            lessonId: plan.kind === 'jump' ? JUMP_ID : plan.lesson.id,
          }}
          quitText={t('session.quitText')}
          onQuit={leave}
          onFinish={finish}
          resume={{ kind: 'lesson', key: lessonKey(place), place, from }}
        />
      </AudioGate>
    );
  }

  const { summary } = outcome;
  const lessons = unitLessons(course, index);
  const position = plan.kind === 'lesson' ? lessons.findIndex((l) => l.id === plan.lesson.id) : -1;
  const nextLesson = summary.passed && position >= 0 ? lessons[position + 1] : undefined;
  const isMilestone = plan.kind === 'lesson' && plan.lesson.id === MILESTONE_ID;
  const nextUnit = units[index + 1];

  let primary: { to: string; label: string } | null = null;
  if (summary.passed) {
    if (plan.kind === 'jump')
      primary = { to: unitPath(course.id, unit.slug), label: t('session.summary.nextUnit') };
    else if (nextLesson) {
      primary = {
        to: lessonPath(course.id, unit.slug, nextLesson.id),
        label: t('session.summary.nextLesson'),
      };
    } else if (isMilestone && nextUnit) {
      primary = { to: unitPath(course.id, nextUnit.slug), label: t('session.summary.nextUnit') };
    }
  }

  return (
    <DayMomentGate moment={outcome.moment}>
      <SessionSummaryView
        title={title}
        summary={summary}
        passAt={plan.spec.passAt}
        graded
        extras={outcome.extras}
        newItems={
          plan.kind === 'lesson' && plan.lesson.kind === 'intro'
            ? [...new Set(plan.lesson.hearing)]
            : []
        }
        notices={
          <>
            {outcome.saveFailed ? (
              <Notice tone="danger">{t('session.summary.saveError')}</Notice>
            ) : null}
            {summary.passed && plan.kind === 'jump' ? (
              <Notice tone="success">{t('session.summary.jumpDone')}</Notice>
            ) : null}
            {outcome.unitCompleted && plan.kind === 'lesson' ? (
              <Notice tone="success">{t('session.summary.unitDone')}</Notice>
            ) : null}
          </>
        }
        actions={
          <>
            <Link to={coursePath(course.id)} className={buttonClasses('ghost')}>
              {t('session.summary.toCourse')}
            </Link>
            <Button
              variant={summary.passed ? 'secondary' : 'primary'}
              icon={<RotateCcw />}
              onClick={onRestart}
            >
              {t('session.summary.again')}
            </Button>
            {primary ? (
              <Link to={primary.to} className={buttonClasses('primary')}>
                {primary.label}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
          </>
        }
      />
    </DayMomentGate>
  );
}

/** Eine Lektion oder ein Springen-Test aus einem Kurs. */
export function LessonPage() {
  const { courseId = '', unitSlug = '', lessonId = '' } = useParams();
  const course = courseById(courseId);
  const index = course ? unitIndex(course, unitSlug) : -1;
  const state = useCourseState(course);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const leaveLesson = useLeaveFocus(course ? coursePath(course.id) : '/lernen');
  const resumeAsked = (useLocation().state as LessonLocationState | null)?.resume === true;
  const routeKey = lessonKey({ courseId, unitSlug, lessonId });
  const [run, setRun] = useState<{
    key: string;
    count: number;
    plan: Plan;
    /** Gespeicherter Stand dieser Lektion (D-163). */
    from: UnfinishedSession | null;
    /** Erst fragen: weitermachen oder von vorn? */
    ask: boolean;
  } | null>(null);

  // Den Plan einmal pro Durchgang festlegen; späterer Fortschritt (z. B. nach dem Speichern)
  // ändert die laufende Lektion nicht mehr.
  if (course && state && index >= 0 && run?.key !== routeKey) {
    const plan = planFor(course, state, index, lessonId, defaultVoice);
    if (plan) {
      // Prüfungen mit Zeitlimit gehen nicht weiter.
      const from =
        plan.kind === 'lesson' && plan.lesson.exam
          ? null
          : savedLesson({ courseId, unitSlug, lessonId });
      setRun({ key: routeKey, count: 0, plan, from, ask: from !== null && !resumeAsked });
    }
  }

  if (!course || index < 0) {
    return (
      <>
        <PageHeader title={t('learn.title')} />
        <Notice tone="warning">{t('learn.notFound')}</Notice>
        <Link to="/lernen" className={`${buttonClasses('secondary')} mt-4`}>
          {t('learn.back')}
        </Link>
      </>
    );
  }
  if (!state) return <PageFallback />;
  if (run?.key !== routeKey) {
    return (
      <>
        <PageHeader title={t('learn.lessonLockedTitle')} />
        <Notice tone="info">{t('learn.lessonLockedText')}</Notice>
        <Link to={coursePath(course.id)} className={`${buttonClasses('primary')} mt-4`}>
          {t('session.summary.toCourse')}
        </Link>
      </>
    );
  }

  const restart = () => {
    const plan = planFor(course, state, index, lessonId, defaultVoice) ?? run.plan;
    setRun({
      key: routeKey,
      count: run.count + 1,
      plan: { ...plan, spec: { ...plan.spec, seed: newSeed(Math.random) } },
      from: null,
      ask: false,
    });
  };

  const units = availableUnits(course);
  const unit = units[index];
  if (run.ask && run.from && unit) {
    return (
      <ResumeChoice
        title={runTitle(run.plan, unit)}
        record={run.from}
        restartLabel={t('resume.restartLesson')}
        onResume={() => setRun({ ...run, ask: false })}
        onRestart={() => {
          discardUnfinished('lesson');
          setRun({ ...run, from: null, ask: false });
        }}
        onClose={leaveLesson}
      />
    );
  }

  return (
    <LessonRun
      key={`${routeKey}:${String(run.count)}`}
      course={course}
      units={units}
      index={index}
      plan={run.plan}
      from={run.from}
      onRestart={restart}
    />
  );
}
