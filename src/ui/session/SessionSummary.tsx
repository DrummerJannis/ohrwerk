import { CircleCheck, CircleDashed } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import type { SessionSummary } from '@/exercises/runner/session';
import type { ItemKey } from '@/exercises/types';
import { cx } from '@/ui/cx';
import { PageHeader } from '@/ui/layout/PageHeader';
import { useLabeler } from './labels';

export interface SessionSummaryViewProps {
  title: string;
  summary: SessionSummary;
  passAt: number;
  /** Wird überhaupt bewertet? Beim freien Üben gibt es kein Bestehen. */
  graded: boolean;
  newItems?: readonly ItemKey[];
  /** Zusätzliche Hinweise, z. B. „Einheit abgeschlossen“. */
  notices?: ReactNode;
  actions: ReactNode;
}

function percent(value: number): number {
  return Math.round(value * 100);
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string | null }) {
  return (
    <div className="rounded-control border border-border bg-surface p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {hint ? <dd className="mt-0.5 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}

/** Lektionsende: ruhige Zusammenfassung mit Trefferquote, Tempo und nächsten Schritten. */
export function SessionSummaryView({
  title,
  summary,
  passAt,
  graded,
  newItems = [],
  notices,
  actions,
}: SessionSummaryViewProps) {
  const labeler = useLabeler();
  const passed = summary.passed;
  const headline = graded
    ? passed
      ? t('session.summary.passed')
      : t('session.summary.failed')
    : t('session.summary.done');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} />
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          className={cx(
            'ohrwerk-pop flex size-16 items-center justify-center rounded-full',
            !graded || passed ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
          )}
        >
          {!graded || passed ? (
            <CircleCheck aria-hidden="true" className="size-9" />
          ) : (
            <CircleDashed aria-hidden="true" className="size-9" />
          )}
        </span>
        <h2 className="text-2xl font-semibold" aria-live="polite">
          {headline}
        </h2>
        {graded ? (
          <p className="text-muted">
            {passed
              ? t('session.summary.passAt', { value: percent(passAt) })
              : `${t('session.summary.passAt', { value: percent(passAt) })} ${t('session.summary.failText')}`}
          </p>
        ) : null}
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat
          label={t('session.summary.accuracy')}
          value={`${String(percent(summary.accuracy))} %`}
          hint={t('session.summary.correctOf', {
            correct: summary.correct,
            total: summary.answered,
          })}
        />
        <Stat
          label={t('session.summary.tempo')}
          value={
            summary.medianRtMs !== null
              ? t('session.summary.tempoValue', {
                  value: (summary.medianRtMs / 1000).toLocaleString('de-DE', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  }),
                })
              : '–'
          }
          hint={
            summary.medianRtMs !== null
              ? t('session.summary.fastShare', { value: percent(summary.fastShare) })
              : null
          }
        />
        <Stat
          label={t('session.summary.retriesTitle')}
          value={String(summary.retries)}
          hint={
            summary.retries > 0
              ? t('session.summary.retries', {
                  correct: summary.retriesCorrect,
                  total: summary.retries,
                })
              : null
          }
        />
      </dl>

      {notices}

      {newItems.length > 0 && passed ? (
        <section aria-labelledby="summary-new" className="rounded-card border border-border p-4">
          <h3 id="summary-new" className="text-sm font-medium text-muted">
            {t('session.summary.newItems')}
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {newItems.map((item) => (
              <li
                key={item}
                className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent"
              >
                {labeler.item(item)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{actions}</div>
    </div>
  );
}
