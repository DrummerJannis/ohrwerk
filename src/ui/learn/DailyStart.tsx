import { Play, SlidersHorizontal } from 'lucide-react';
import { createElement, useId, useState } from 'react';
import { exerciseTitle } from '@/content/exercise-titles';
import { SEP, t } from '@/content/i18n';
import { plannedMinutes } from '@/learning/daily';
import { Button, Notice, Switch } from '@/ui/components';
import { courseById } from './catalog';
import { courseIcon } from './course-icons';
import type { DailyCourse, DailyTraining } from './daily-data';

export interface DailyStartProps {
  training: DailyTraining;
  onStart: () => void;
  /** Kurs für heute (und künftig) ein- oder ausschalten. */
  onCourse: (courseId: string, included: boolean) => void;
  /** Thema wieder ins Tagestraining aufnehmen. */
  onTopic: (exercise: string, included: boolean) => void;
}

function courseTitle(id: string): string {
  return id === '' ? t('daily.noCourse') : (courseById(id)?.title ?? id);
}

function cardCount(count: number): string {
  return count === 1 ? t('daily.courseCardsOne') : t('daily.courseCards', { count });
}

/** Startbildschirm des Tagestrainings: was heute drankommt und welche Kurse dabei sind. */
export function DailyStart({ training, onStart, onCourse, onTopic }: DailyStartProps) {
  const { plan, courses, excludedTopics } = training;
  const ready = training.spec !== null;
  const [editing, setEditing] = useState(false);
  const open = editing || !ready;
  const listId = useId();
  const included = courses.filter((c) => c.included);
  const left = courses.filter((c) => !c.included);
  const minutes = plannedMinutes(plan);
  const parts = [
    plan.counts.due > 0 ? t('daily.partDue', { count: plan.counts.due }) : null,
    plan.counts.weak > 0 ? t('daily.partWeak', { count: plan.counts.weak }) : null,
    plan.counts.contrast > 0 ? t('daily.partContrast', { count: plan.counts.contrast }) : null,
    plan.counts.fill > 0 ? t('daily.partFill', { count: plan.counts.fill }) : null,
  ].filter((p) => p !== null);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="daily-plan-title"
        className="rounded-card bg-surface sand p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2
              id="daily-plan-title"
              className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance tabular-nums"
            >
              {ready
                ? plan.questions === 1
                  ? t('daily.questionsOne')
                  : t('daily.questions', { count: plan.questions })
                : t('daily.todayTitle')}
            </h2>
            {ready ? (
              <p className="mt-1 text-sm text-muted">
                {[t('daily.length', { value: minutes }), ...parts].map((part, i) => (
                  <span key={part}>
                    {i > 0 ? SEP : null}
                    <span className="whitespace-nowrap">{part}</span>
                  </span>
                ))}
              </p>
            ) : null}
            {ready && training.variety ? (
              <p className="mt-2 text-sm text-pretty text-muted" data-variety="">
                {t('daily.variety')}
              </p>
            ) : null}
          </div>
          <Button
            variant="primary"
            size="lg"
            icon={<Play />}
            disabled={!ready}
            onClick={onStart}
            className="w-full sm:w-auto"
          >
            {t('daily.go')}
          </Button>
        </div>
        {!ready ? (
          <Notice tone="warning" className="mt-4">
            {t('daily.nothingSelected')}
          </Notice>
        ) : null}

        {courses.length > 0 ? (
          <div className="mt-5 border-t-[0.5px] border-[var(--separator)] pt-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">{t('daily.todayTitle')}</h3>
              {ready ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<SlidersHorizontal />}
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => setEditing((e) => !e)}
                >
                  {editing ? t('daily.adjustDone') : t('daily.adjust')}
                </Button>
              ) : null}
            </div>
            <div id={listId}>
              {open ? (
                <>
                  <ul className="mt-2 divide-y-[0.5px] divide-[var(--separator)]">
                    {courses.map((course) => (
                      <CourseSwitch
                        key={course.id}
                        course={course}
                        onCourse={(id, on) => {
                          // Offen lassen, auch wenn die Auswahl dadurch wieder startklar ist.
                          setEditing(true);
                          onCourse(id, on);
                        }}
                      />
                    ))}
                  </ul>
                  <p className="mt-2 text-sm text-muted">{t('daily.todayHint')}</p>
                </>
              ) : (
                <>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {included.map((course) => (
                      <li
                        key={course.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fill)] py-1 pr-3 pl-2 text-sm font-semibold"
                      >
                        {createElement(courseIcon(course.id), {
                          'aria-hidden': true,
                          className: 'size-4 text-accent',
                        })}
                        {courseTitle(course.id)}
                      </li>
                    ))}
                  </ul>
                  {left.length > 0 ? (
                    <p className="mt-3 text-sm text-muted">
                      {t('daily.notToday', {
                        list: left.map((c) => courseTitle(c.id)).join(', '),
                      })}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {excludedTopics.length > 0 ? (
        <section
          aria-labelledby="daily-topics-title"
          className="border-t-[0.5px] border-[var(--separator)] pt-6"
        >
          <h2 id="daily-topics-title" className="text-xl font-bold tracking-tight">
            {t('daily.topicsTitle')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('daily.topicsHint')}</p>
          <ul className="mt-3 divide-y-[0.5px] divide-[var(--separator)]">
            {excludedTopics.map((topic) => (
              <li
                key={topic.exercise}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <span className="min-w-0">
                  <span className="block font-medium hyphenate">
                    {exerciseTitle(topic.exercise)}
                  </span>
                  <span className="block text-sm text-muted">{cardCount(topic.cards)}</span>
                </span>
                <Button
                  size="sm"
                  className="shrink-0 whitespace-nowrap"
                  aria-label={t('daily.topicIncludeLabel', {
                    topic: exerciseTitle(topic.exercise),
                  })}
                  onClick={() => onTopic(topic.exercise, true)}
                >
                  {t('daily.topicInclude')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function CourseSwitch({
  course,
  onCourse,
}: {
  course: DailyCourse;
  onCourse: DailyStartProps['onCourse'];
}) {
  return (
    <li className="py-3 last:pb-0">
      <Switch
        label={courseTitle(course.id)}
        description={cardCount(course.cards)}
        checked={course.included}
        onChange={(on) => onCourse(course.id, on)}
      />
    </li>
  );
}
