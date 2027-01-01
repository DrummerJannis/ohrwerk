import { ArrowRight, CircleCheck, Flag, Play, SkipForward } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SEP, t } from '@/content/i18n';
import type { SessionSpec } from '@/exercises/runner/session';
import { PASS_MILESTONE } from '@/learning/courses/lessons';
import {
  PLACEMENT_ID,
  placementEntry,
  placementSteps,
  type PlacementStep,
} from '@/learning/courses/placement';
import type { CourseState } from '@/learning/courses/progress';
import { newSeed, placementSessionSpec } from '@/learning/courses/session-spec';
import { unitId, type CourseDef, type UnitDef } from '@/learning/courses/types';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Card, Notice, ProgressBar } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { PAGE_TITLE_ID, PageHeader } from '@/ui/layout/PageHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { PageFallback } from '@/ui/layout/PageFallback';
import { useSettings } from '@/state/settings-store';
import { availableUnits } from '@/ui/learn/catalog';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { coursePath } from '@/ui/learn/paths';
import { dayMoment, saveJumpOutcome, type DayMoment } from '@/ui/learn/record';
import { sectionName } from '@/ui/learn/sections';
import { useCourseStates } from '@/ui/learn/use-learning';
import { SessionScreen, type FinishedSession } from '@/ui/session/SessionScreen';
import { cx } from '@/ui/cx';

/** Ein Kurs im Einstufungstest: seine Einheiten und Schritte ab der aktuellen Einheit. */
interface CoursePlan {
  course: CourseDef;
  units: UnitDef[];
  steps: PlacementStep[];
}

interface CourseOutcome {
  plan: CoursePlan;
  /** tested: eingestuft; skipped: ausgelassen; before: war schon abgeschlossen. */
  status: 'tested' | 'skipped' | 'before';
  passed: number;
}

interface StepResult {
  passed: boolean;
  percent: number;
  saveFailed: boolean;
}

interface Flow {
  /** Kurse, die nach dem aktuellen noch kommen. */
  queue: CourseDef[];
  plan: CoursePlan;
  step: number;
  passed: number;
  phase: 'run' | 'result';
  /** Der Kurs ist fertig eingestuft (nicht bestanden, alles bestanden oder „Hier einsteigen“). */
  ended: boolean;
  spec: SessionSpec;
  key: number;
  last: StepResult | null;
  /** Ergebnisse der Kurse davor. */
  outcomes: CourseOutcome[];
  /** Danach ausgelassene Kurse. */
  after: CourseOutcome[];
}

const PERCENT = Math.round(PASS_MILESTONE * 100);

function planOf(state: CourseState): CoursePlan | null {
  if (state.current === null) return null;
  const units = availableUnits(state.course);
  const steps = placementSteps(units, state.current, state.course.jump);
  return steps.length > 0 ? { course: state.course, units, steps } : null;
}

/** Kurse, die sich einstufen lassen (mit mindestens einem abfragbaren Abschnitt). */
function placeable(states: readonly CourseState[]): CourseState[] {
  return states.filter((s) => placementSteps(availableUnits(s.course), 0).length > 0);
}

function stepSpec(plan: CoursePlan, step: number): SessionSpec {
  const current = plan.steps[step];
  if (!current) throw new Error('Einstufung: Schritt fehlt');
  return placementSessionSpec(current.test, newSeed(Math.random));
}

function questionsOf(plan: CoursePlan): number {
  return plan.steps.reduce((sum, s) => sum + s.test.questions, 0);
}

/** Einheit, bei der ein Kurs nach `passed` erledigten Abschnitten weitergeht (null = fertig). */
function entryUnit(plan: CoursePlan, passed: number): { number: number; title: string } | null {
  const index = placementEntry(plan.steps, passed, plan.units.length);
  const unit = index === null ? undefined : plan.units[index];
  return index === null || !unit ? null : { number: index + 1, title: unit.title };
}

function useFocusTitle(key: string) {
  useEffect(() => {
    document.getElementById(PAGE_TITLE_ID)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [key]);
}

function CourseRow({
  state,
  onStart,
}: {
  state: CourseState;
  onStart: (state: CourseState) => void;
}) {
  const plan = planOf(state);
  const entry = state.current === null ? undefined : state.units[state.current]?.unit;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <span className="min-w-0 flex-1 basis-48">
        <span className="block font-medium hyphenate">{state.course.title}</span>
        {plan && entry && state.current !== null ? (
          <>
            {/* Zwei Zeilen statt einer langen: bricht nie mitten in „6 Abschnitte“ um (D-138). */}
            <span className="block text-sm text-muted">
              {t('placement.statusStart', { number: state.current + 1, title: entry.title })}
            </span>
            <span className="block text-sm text-muted">
              {plan.steps.length === 1
                ? t('placement.statusStepsOne', { questions: questionsOf(plan) })
                : t('placement.statusSteps', {
                    count: plan.steps.length,
                    questions: questionsOf(plan),
                  })}
            </span>
          </>
        ) : (
          <span className="block text-sm text-muted">{t('placement.statusDone')}</span>
        )}
      </span>
      {plan ? (
        <Button
          variant="secondary"
          size="sm"
          icon={<Play />}
          aria-label={t('placement.startLabel', { course: state.course.title })}
          onClick={() => onStart(state)}
        >
          {t('placement.start')}
        </Button>
      ) : (
        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
      )}
    </li>
  );
}

function Setup({
  states,
  onStart,
}: {
  states: CourseState[];
  onStart: (queue: CourseDef[]) => void;
}) {
  const courses = placeable(states);
  const core = courses.filter((s) => s.course.core);
  const extra = courses.filter((s) => !s.course.core);
  const open = core.filter((s) => planOf(s) !== null);
  return (
    <>
      <BackLink to="/lernen" label={t('learn.back')} />
      <PageHeader title={t('placement.title')} intro={t('placement.intro')} />
      <div className="flex flex-col gap-8">
        <Card title={t('placement.all')}>
          {open.length > 0 ? (
            <>
              <p className="text-muted">{t('placement.allHint', { count: open.length })}</p>
              <Button
                className="mt-4"
                variant="primary"
                icon={<Play />}
                onClick={() => onStart(open.map((s) => s.course))}
              >
                {t('placement.allStart')}
              </Button>
            </>
          ) : (
            <p className="text-muted">{t('placement.allDone')}</p>
          )}
        </Card>
        <Card variant="open" title={t('placement.howTitle')}>
          <ul className="max-w-[65ch] list-disc space-y-1.5 pl-5 text-muted">
            <li>{t('placement.how1')}</li>
            <li>{t('placement.how2', { percent: PERCENT })}</li>
            <li>{t('placement.how3')}</li>
            <li>{t('placement.how4')}</li>
          </ul>
        </Card>
        {[
          { title: t('placement.core'), list: core },
          { title: t('placement.extra'), list: extra },
        ].map((group) =>
          group.list.length > 0 ? (
            <Card key={group.title} variant="open" title={group.title}>
              <ul className="-mt-3 divide-y-[0.5px] divide-[var(--separator)]">
                {group.list.map((state) => (
                  <CourseRow
                    key={state.course.id}
                    state={state}
                    onStart={(s) => onStart([s.course])}
                  />
                ))}
              </ul>
            </Card>
          ) : null,
        )}
      </div>
    </>
  );
}

function ResultHeader({
  tone,
  title,
  text,
}: {
  tone: 'success' | 'accent';
  title: string;
  text: string;
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span
        aria-hidden="true"
        className={cx(
          'grid size-20 place-items-center rounded-full',
          tone === 'success' ? 'bg-success-soft text-success' : 'bg-accent-soft text-accent',
        )}
      >
        {tone === 'success' ? <CircleCheck className="size-10" /> : <Flag className="size-10" />}
      </span>
      <PageHeaderLike title={title} />
      <p className="max-w-xl text-muted">{text}</p>
    </div>
  );
}

/** Seitentitel der Ergebnisansicht (fokussierbar wie PageHeader, aber zentriert). */
function PageHeaderLike({ title }: { title: string }) {
  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);
  return (
    <h1
      id={PAGE_TITLE_ID}
      tabIndex={-1}
      className="text-[1.75rem] leading-tight font-semibold tracking-tight outline-none sm:text-3xl"
    >
      {title}
    </h1>
  );
}

function Summary({ outcomes }: { outcomes: CourseOutcome[] }) {
  return (
    <>
      <PageHeader title={t('placement.summaryTitle')} intro={t('placement.summaryIntro')} />
      <Card>
        <ul data-summary-actions className="-my-3 divide-y-[0.5px] divide-[var(--separator)]">
          {outcomes.map(({ plan, status, passed }) => {
            const entry = entryUnit(plan, passed);
            const text =
              status === 'skipped'
                ? t('placement.summarySkipped')
                : status === 'before'
                  ? t('placement.summaryBefore')
                  : entry
                    ? t('placement.summaryEntry', entry)
                    : t('placement.summaryDone');
            const done = status === 'before' || (status === 'tested' && entry === null);
            return (
              <li key={plan.course.id} className="flex items-center gap-4 py-3">
                {done ? (
                  <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                ) : status === 'skipped' ? (
                  <SkipForward aria-hidden="true" className="size-5 shrink-0 text-muted" />
                ) : (
                  <Flag aria-hidden="true" className="size-5 shrink-0 text-accent" />
                )}
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block font-medium hyphenate">{plan.course.title}</span>
                    <span className="block text-sm text-muted">
                      {text}
                      {status === 'tested'
                        ? `${SEP}${t('placement.summaryPassed', { count: passed, total: plan.steps.length })}`
                        : null}
                    </span>
                  </span>
                  <Link
                    to={coursePath(plan.course.id)}
                    className={buttonClasses('secondary', 'sm')}
                    aria-label={t('placement.toCourseLabel', { course: plan.course.title })}
                  >
                    {t('placement.toCourse')}
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
      <div data-summary-actions className="mt-6 flex flex-wrap justify-end gap-3">
        <Link to="/lernen" className={buttonClasses('primary')}>
          {t('placement.toLearn')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </>
  );
}

function NextCourse({
  next,
  onContinue,
  onSkip,
  onFinish,
}: {
  next: CourseDef | undefined;
  onContinue: () => void;
  onSkip: () => void;
  onFinish: () => void;
}) {
  if (!next) {
    return (
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="primary" icon={<Flag />} onClick={onFinish}>
          {t('placement.finish')}
        </Button>
      </div>
    );
  }
  return (
    <Card title={t('placement.upNext', { course: next.title })}>
      <p className="hyphenate text-muted">{next.description}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onFinish}>
          {t('placement.finish')}
        </Button>
        <Button
          variant="secondary"
          icon={<SkipForward />}
          aria-label={t('placement.skipCourseLabel', { course: next.title })}
          onClick={onSkip}
        >
          {t('placement.skipCourse')}
        </Button>
        <Button variant="primary" onClick={onContinue}>
          {t('placement.nextCourse', { course: next.title })}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </Card>
  );
}

/** Einstufungstest: Kurs für Kurs, Abschnitt für Abschnitt, bis etwas noch nicht sitzt. */
export function PlacementPage() {
  const states = useCourseStates();
  const [flow, setFlow] = useState<Flow | null>(null);
  const [summary, setSummary] = useState<CourseOutcome[] | null>(null);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  useFocusTitle(
    summary
      ? 'summary'
      : flow
        ? `${flow.plan.course.id}:${String(flow.key)}:${flow.phase}:${String(flow.ended)}:${String(flow.queue.length)}`
        : 'setup',
  );

  if (!states) return <PageFallback />;
  const stateOf = (course: CourseDef) => states.find((s) => s.course.id === course.id);

  // Der Lerntag-Moment (D-134) kommt erst nach der ganzen Einstufung, nicht zwischen den
  // Abschnitten: Er steht bereit, bevor die Übersicht erscheint.
  const showSummary = (outcomes: CourseOutcome[]) => {
    void dayMoment(useSettings.getState().dailyGoal)
      .catch(() => null)
      .then((found) => {
        setMoment(found);
        setFlow(null);
        setSummary(outcomes);
      });
  };

  /** Startet den nächsten Kurs aus `queue`, der noch etwas einzustufen hat. */
  const advance = (queue: readonly CourseDef[], outcomes: CourseOutcome[], key: number) => {
    const rest = [...queue];
    const collected = [...outcomes];
    for (let course = rest.shift(); course; course = rest.shift()) {
      const state = stateOf(course);
      const plan = state ? planOf(state) : null;
      if (plan) {
        setSummary(null);
        setFlow({
          queue: rest,
          plan,
          step: 0,
          passed: 0,
          phase: 'run',
          ended: false,
          spec: stepSpec(plan, 0),
          key: key + 1,
          last: null,
          outcomes: collected,
          after: [],
        });
        return;
      }
      collected.push({
        plan: { course, units: availableUnits(course), steps: [] },
        status: 'before',
        passed: 0,
      });
    }
    showSummary(collected);
  };

  if (summary) {
    return (
      <DayMomentGate moment={moment}>
        <Summary outcomes={summary} />
      </DayMomentGate>
    );
  }
  if (!flow) return <Setup states={states} onStart={(queue) => advance(queue, [], 0)} />;

  const { plan } = flow;
  const step = plan.steps[flow.step];
  if (!step) return null;
  const current: CourseOutcome = { plan, status: 'tested', passed: flow.passed };

  if (flow.phase === 'run') {
    const finish = (finished: FinishedSession) => {
      const percent = Math.floor(finished.summary.score * 100 + 1e-9);
      void saveJumpOutcome({
        course: plan.course,
        units: plan.units,
        test: step.test,
        summary: finished.summary,
        sessionId: finished.sessionId,
        title: `${t('placement.title')}: ${sectionName(step.section)}`,
        lessonId: PLACEMENT_ID,
      })
        .then(() => ({ passed: finished.summary.passed, percent, saveFailed: false }))
        .catch(() => ({ passed: false, percent, saveFailed: true }))
        .then((last) =>
          setFlow((f) =>
            f
              ? {
                  ...f,
                  phase: 'result',
                  last,
                  passed: f.passed + (last.passed ? 1 : 0),
                  ended: !last.passed || f.step + 1 >= f.plan.steps.length,
                }
              : f,
          ),
        );
    };
    const first = plan.units[step.test.from];
    return (
      <AudioGate>
        <SessionScreen
          key={flow.key}
          title={t('placement.sessionTitle', { course: plan.course.title })}
          spec={flow.spec}
          hearing={null}
          rules={t('placement.rules', {
            section: step.section,
            name: sectionName(step.section),
            questions: step.test.questions,
            percent: PERCENT,
          })}
          meta={{
            type: 'placement',
            courseId: plan.course.id,
            unitId: first ? unitId(plan.course.id, first.slug) : null,
            lessonId: PLACEMENT_ID,
          }}
          quitTitle={t('placement.quitTitle')}
          quitText={t('placement.quitText')}
          onQuit={() =>
            showSummary([
              ...flow.outcomes,
              flow.passed > 0 ? current : { plan, status: 'skipped', passed: 0 },
            ])
          }
          onFinish={finish}
        />
      </AudioGate>
    );
  }

  const last = flow.last;
  if (!last) return null;
  const nextStep = plan.steps[flow.step + 1];
  const entry = entryUnit(plan, flow.passed);
  const course = plan.course.title;
  const outcomes = [...flow.outcomes, current, ...flow.after];
  const nextCourse = flow.queue[0];

  let header: ReactNode;
  if (last.passed && nextStep && !flow.ended) {
    header = (
      <ResultHeader
        tone="success"
        title={t('placement.stepPassed', { section: step.section })}
        text={t('placement.stepPassedText', {
          percent: last.percent,
          name: sectionName(nextStep.section),
        })}
      />
    );
  } else if (last.passed && entry === null) {
    header = (
      <ResultHeader
        tone="success"
        title={t('placement.coursePassed', { course })}
        text={t('placement.coursePassedText', { percent: last.percent })}
      />
    );
  } else if (last.passed) {
    // „Hier einsteigen“ nach einem bestandenen Abschnitt.
    header = (
      <ResultHeader
        tone="accent"
        title={t('placement.stepFailed')}
        text={t('placement.stopped', {
          course,
          number: entry?.number ?? 1,
          title: entry?.title ?? '',
        })}
      />
    );
  } else {
    header = (
      <ResultHeader
        tone="accent"
        title={t('placement.stepFailed')}
        text={t(flow.passed === 0 ? 'placement.stepFailedFirst' : 'placement.stepFailedText', {
          percent: last.percent,
          pass: PERCENT,
          course,
          number: entry?.number ?? 1,
          title: entry?.title ?? '',
        })}
      />
    );
  }

  const progress = t('placement.summaryPassed', { count: flow.passed, total: plan.steps.length });
  return (
    <div className="flex flex-col gap-6">
      {header}
      {last.saveFailed ? <Notice tone="danger">{t('placement.saveError')}</Notice> : null}
      <Card>
        <ProgressBar
          value={flow.passed}
          max={plan.steps.length}
          tone={entry === null ? 'success' : 'accent'}
          label={progress}
          valueText={progress}
        />
        <p className="mt-2 text-sm text-muted">{progress}</p>
      </Card>
      {!flow.ended && nextStep ? (
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={() => setFlow({ ...flow, ended: true })}>
            {t('placement.stopHere')}
          </Button>
          <Button
            variant="primary"
            onClick={() =>
              setFlow({
                ...flow,
                step: flow.step + 1,
                phase: 'run',
                spec: stepSpec(plan, flow.step + 1),
                key: flow.key + 1,
                last: null,
              })
            }
          >
            {t('placement.nextSection', { section: nextStep.section })}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ) : (
        <NextCourse
          next={nextCourse}
          onContinue={() => advance(flow.queue, outcomes, flow.key)}
          onSkip={() => {
            if (!nextCourse) return;
            const state = stateOf(nextCourse);
            const skipped: CourseOutcome = {
              plan: (state ? planOf(state) : null) ?? {
                course: nextCourse,
                units: availableUnits(nextCourse),
                steps: [],
              },
              status: 'skipped',
              passed: 0,
            };
            const rest = flow.queue.slice(1);
            if (rest.length === 0) showSummary([...outcomes, skipped]);
            else setFlow({ ...flow, queue: rest, after: [...flow.after, skipped] });
          }}
          onFinish={() => showSummary(outcomes)}
        />
      )}
    </div>
  );
}
