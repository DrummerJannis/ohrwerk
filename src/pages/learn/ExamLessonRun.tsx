import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import type { SessionSpec } from '@/exercises/runner/session';
import { MILESTONE_ID } from '@/learning/courses/lessons';
import { unitId, type CourseDef, type LessonSpec, type UnitDef } from '@/learning/courses/types';
import {
  EXAM_PASS,
  examMinutes,
  examTimeLimitMs,
  formatGrade,
  gradeFor,
  scoreExam,
  type ExamScore,
} from '@/learning/exam';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Notice } from '@/ui/components';
import { ExamResultView } from '@/ui/exam/ExamResultView';
import { saveExam } from '@/ui/exam/record';
import { unitLessons } from '@/ui/learn/catalog';
import { coursePath, lessonPath, unitPath } from '@/ui/learn/paths';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { markJustPassed } from '@/ui/learn/just-passed';
import { dayMoment, saveLessonOutcome, type DayMoment } from '@/ui/learn/record';
import { useSettings } from '@/state/settings-store';
import { SessionScreen, type FinishedSession } from '@/ui/session/SessionScreen';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

interface Outcome {
  finished: FinishedSession;
  score: ExamScore;
  passed: boolean;
  unitCompleted: boolean;
  saveFailed: boolean;
  moment: DayMoment | null;
}

/** Eine Prüfungslektion im Kurs „Prüfungsvorbereitung“: Probelauf oder Prüfung mit Note. */
export function ExamLessonRun({
  course,
  units,
  index,
  lesson,
  spec,
  onRestart,
}: {
  course: CourseDef;
  units: readonly UnitDef[];
  index: number;
  lesson: LessonSpec;
  spec: SessionSpec;
  onRestart: () => void;
}) {
  const leave = useLeaveFocus(coursePath(course.id));
  const [startedAt] = useState(() => Date.now());
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const unit = units[index];
  const exam = lesson.exam;
  if (!unit || !exam) return null;
  const title = `${unit.title}\u00a0· ${lesson.title}`;
  const trial = exam.conditions.feedback === 'immediate';
  const grade = formatGrade(gradeFor(lesson.passAt));
  const percent = Math.round(lesson.passAt * 100);

  const finish = (finished: FinishedSession) => {
    const score = scoreExam(exam.parts, finished.state.slots, finished.state.results);
    const passed = score.share >= lesson.passAt - 1e-9;
    const summary = { ...finished.summary, passed, score: score.share };
    const id = unitId(course.id, unit.slug);
    const save = Promise.all([
      saveLessonOutcome({ course, unit, lesson, summary, sessionId: finished.sessionId }),
      saveExam({
        examId: `${id}.${lesson.id}`,
        profile: exam.profile,
        title,
        score,
        passed,
        sessionId: finished.sessionId,
        timedOut: finished.timedOut,
        trial,
        startedAt,
        course: { courseId: course.id, unitId: id, lessonId: lesson.id },
      }),
    ]);
    void save
      .then(async ([saved]) => {
        if (passed)
          markJustPassed({ courseId: course.id, unitSlug: unit.slug, lessonId: lesson.id });
        const moment = await dayMoment(useSettings.getState().dailyGoal).catch(() => null);
        setOutcome({
          finished,
          score,
          passed,
          unitCompleted: saved.unitCompleted,
          saveFailed: false,
          moment,
        });
      })
      .catch(() =>
        setOutcome({
          finished,
          score,
          passed,
          unitCompleted: false,
          saveFailed: true,
          moment: null,
        }),
      );
  };

  if (!outcome) {
    return (
      <AudioGate>
        <SessionScreen
          title={title}
          spec={spec}
          hearing={null}
          rules={
            trial
              ? t('exam.lessonRulesTrial', { percent, grade })
              : t('exam.lessonRulesExam', { minutes: examMinutes(exam.parts), percent, grade })
          }
          meta={{
            type: 'lesson',
            courseId: course.id,
            unitId: unitId(course.id, unit.slug),
            lessonId: lesson.id,
          }}
          {...(trial ? {} : { quitTitle: t('exam.quitTitle') })}
          quitText={t('session.quitText')}
          onQuit={leave}
          onFinish={finish}
          mode={{
            feedback: exam.conditions.feedback,
            timeLimitMs: exam.conditions.timeLimit ? examTimeLimitMs(exam.parts) : null,
          }}
        />
      </AudioGate>
    );
  }

  const lessons = unitLessons(course, index);
  const position = lessons.findIndex((l) => l.id === lesson.id);
  const nextLesson = outcome.passed && position >= 0 ? lessons[position + 1] : undefined;
  const nextUnit = units[index + 1];
  const primary = nextLesson
    ? {
        to: lessonPath(course.id, unit.slug, nextLesson.id),
        label: t('session.summary.nextLesson'),
      }
    : outcome.passed && lesson.id === MILESTONE_ID && nextUnit
      ? { to: unitPath(course.id, nextUnit.slug), label: t('session.summary.nextUnit') }
      : null;
  const almost = !outcome.passed && outcome.score.share >= EXAM_PASS - 1e-9;

  return (
    <DayMomentGate moment={outcome.moment}>
      <ExamResultView
        title={title}
        score={outcome.score}
        state={outcome.finished.state}
        timedOut={outcome.finished.timedOut}
        passAt={lesson.passAt}
        notices={
          <>
            {outcome.saveFailed ? (
              <Notice tone="danger">{t('session.summary.saveError')}</Notice>
            ) : null}
            {almost ? <Notice tone="info">{t('exam.lessonAlmost', { grade })}</Notice> : null}
            {outcome.unitCompleted ? (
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
              variant={outcome.passed ? 'secondary' : 'primary'}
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
