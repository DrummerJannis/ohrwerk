import { Check, Minus, Play, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import { exerciseLogic } from '@/exercises/registry';
import type { SessionState } from '@/exercises/runner/session';
import { EXAM_PASS, formatGrade, formatPoints, type ExamScore } from '@/learning/exam';
import { Button, Card, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { PageHeader } from '@/ui/layout/PageHeader';
import { useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';

export interface ExamResultViewProps {
  title: string;
  score: ExamScore;
  state: SessionState;
  timedOut: boolean;
  /** Bestehensgrenze (frei 50 %, im Kurs evtl. strenger). */
  passAt?: number;
  /** Zusätzliche Hinweise, z. B. zur Kurslektion. */
  notices?: ReactNode;
  actions: ReactNode;
}

function percent(share: number): number {
  return Math.floor(share * 100 + 1e-9);
}

/** Antworten mit Lösung, Teil für Teil, jede Aufgabe noch einmal anhörbar. */
function Review({ state }: { state: SessionState }) {
  const labeler = useLabeler();
  const player = usePlayer();
  let n = 0;
  const groups = state.spec.parts.map((part, index) => ({
    label: part.label ?? '',
    rows: state.slots
      .map((slot, i) => ({ slot, result: state.results[i] ?? null }))
      .filter(({ slot }) => slot.part === index && slot.retryOf === null)
      .map((row) => ({ ...row, n: ++n })),
  }));

  return (
    <div className="flex flex-col gap-5">
      {groups
        .filter((g) => g.rows.length > 0)
        .map((group) => (
          <section key={group.label} aria-label={group.label}>
            <h3 className="mb-2 text-sm font-medium text-muted">{group.label}</h3>
            <ul className="divide-y divide-border rounded-control border border-border">
              {group.rows.map(({ slot, result, n: number }) => {
                const correct = result?.evaluation.correct ?? false;
                const logic = exerciseLogic(slot.exercise);
                const playback = logic.playback(slot.q);
                return (
                  <li key={number} className="flex items-start gap-3 p-3">
                    <span
                      className={cx(
                        'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full',
                        result === null
                          ? 'bg-surface-3 text-muted'
                          : correct
                            ? 'bg-success-soft text-success'
                            : 'bg-warning-soft text-warning',
                      )}
                    >
                      {result === null ? (
                        <Minus aria-hidden="true" className="size-4" />
                      ) : correct ? (
                        <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                      ) : (
                        <X aria-hidden="true" className="size-4" strokeWidth={3} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">
                        {t('exam.result.question', { n: number })}
                        <span className="sr-only">
                          {': '}
                          {result === null
                            ? t('exam.result.notAnswered')
                            : correct
                              ? t('session.correct')
                              : t('session.wrong')}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted">{t('exam.result.solution')}: </span>
                        {labeler.solution(slot.exercise, slot.q)}
                      </p>
                      {!correct ? (
                        <p>
                          <span className="text-muted">{t('exam.result.yourAnswer')}: </span>
                          {result === null
                            ? t('exam.result.notAnswered')
                            : labeler.answer(slot.exercise, slot.q, result.answer)}
                        </p>
                      ) : null}
                    </div>
                    {playback.autoPlay !== false && !playback.ab ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Play />}
                        aria-label={t('exam.result.listenLabel', { n: number })}
                        onClick={() =>
                          player.play(playback.main, {
                            voice: slot.q.voice,
                            tempo: playback.tempo,
                          })
                        }
                      >
                        {t('exam.result.listen')}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}

/** Prüfungsende: Note, Punkte je Teil und alle Antworten mit Lösung. */
export function ExamResultView({
  title,
  score,
  state,
  timedOut,
  passAt = EXAM_PASS,
  notices,
  actions,
}: ExamResultViewProps) {
  const passed = score.share >= passAt - 1e-9;
  const encourage =
    score.grade <= 1.7
      ? t('exam.result.encourageTop')
      : passed
        ? t('exam.result.encouragePass')
        : t('exam.result.encourageFail');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} />
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="text-sm text-muted">{t('exam.result.grade')}</span>
        <span
          className={cx(
            'ohrwerk-pop flex size-24 items-center justify-center rounded-full text-4xl font-semibold tabular-nums',
            passed ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
          )}
        >
          {formatGrade(score.grade)}
        </span>
        <h2 className="text-2xl font-semibold" aria-live="polite">
          {passed ? t('exam.result.passed') : t('exam.result.failed')}
          <span className="sr-only">
            {' · '}
            {t('exam.result.grade')} {formatGrade(score.grade)}
          </span>
        </h2>
        <p className="text-muted tabular-nums">
          {t('exam.result.points', {
            points: formatPoints(score.points),
            max: formatPoints(score.max),
            percent: percent(score.share),
          })}
        </p>
        <p className="max-w-md">{encourage}</p>
      </div>

      {timedOut ? <Notice tone="warning">{t('exam.result.timedOut')}</Notice> : null}
      {notices}

      <Card title={t('exam.result.byPart')}>
        <ul className="flex flex-col gap-3">
          {score.parts
            .filter((p) => p.questions > 0)
            .map((part) => {
              const share = part.max > 0 ? part.points / part.max : 0;
              return (
                <li key={part.id} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{part.title}</span>
                    <span className="text-muted tabular-nums">
                      {t('exam.result.partPoints', {
                        points: formatPoints(part.points),
                        max: formatPoints(part.max),
                      })}
                    </span>
                  </div>
                  <ProgressBar
                    value={share * 100}
                    label={part.title}
                    valueText={`${String(percent(share))} %`}
                    tone={share >= 0.8 ? 'success' : 'accent'}
                    className="h-1.5"
                  />
                </li>
              );
            })}
        </ul>
        <p className="mt-4 text-xs text-muted">
          <span className="font-medium">{t('exam.result.gradeKey')}:</span>{' '}
          {t('exam.result.gradeKeyText')}
        </p>
      </Card>

      <Card title={t('exam.result.review')} description={t('exam.result.reviewHint')}>
        <Review state={state} />
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{actions}</div>
    </div>
  );
}
