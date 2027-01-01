import { Check, CircleCheck, CircleDashed, Coffee, Sparkles, TrendingUp, X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { t } from '@/content/i18n';
import type { SessionSummary } from '@/exercises/runner/session';
import type { ItemKey } from '@/exercises/types';
import { playCue } from '@/ui/audio/cues';
import { haptic } from '@/ui/feedback/haptics';
import { cx } from '@/ui/cx';
import { hash32, keyMode } from '@/ui/figures/chladni';
import { DIAL_SWEEP_MS, PlateDial } from '@/ui/figures/PlateDial';
import { SoundPlate } from '@/ui/figures/SoundPlate';
import { useCountUp } from '@/ui/hooks/useCountUp';
import type { ProgressMirror, SummaryExtras } from '@/ui/learn/insights';
import { PageHeader } from '@/ui/layout/PageHeader';
import { StatGrid } from '@/ui/stats/StatGrid';
import { useLabeler } from './labels';
import { MistakeReview } from './MistakeReview';

export interface SessionSummaryViewProps {
  title: string;
  summary: SessionSummary;
  passAt: number;
  /** Wird überhaupt bewertet? Beim freien Üben gibt es kein Bestehen. */
  graded: boolean;
  newItems?: readonly ItemKey[];
  /** Zusätzliche Hinweise, z. B. „Einheit abgeschlossen“. */
  notices?: ReactNode;
  /** Fehler zum Nachhören, Fortschritts-Spiegel und Pausen-Hinweis (D-135). */
  extras?: SummaryExtras | null;
  actions: ReactNode;
}

function percent(value: number): number {
  return Math.round(value * 100);
}

/** Abgerundet, damit „80 %“ nie angezeigt wird, wenn 79,6 % nicht zum Bestehen reichen. */
function percentDown(value: number): number {
  return Math.floor(value * 100 + 1e-9);
}

function Criterion({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={cx(
          'flex size-5 shrink-0 items-center justify-center rounded-full',
          ok ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
        )}
      >
        {ok ? (
          <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
        ) : (
          <X aria-hidden="true" className="size-3.5" strokeWidth={3} />
        )}
      </span>
      <span>
        <span className="sr-only">
          {ok ? t('session.summary.criterionOk') : t('session.summary.criterionMissing')}:{' '}
        </span>
        {text}
      </span>
    </li>
  );
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string | null }) {
  return (
    <div className="min-w-0 border-l border-border-strong/40 pl-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl leading-tight font-bold tracking-tight">{value}</dd>
      {hint ? <dd className="mt-0.5 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}

function mirrorDate(at: number): string {
  const date = new Date(at);
  return date.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

/** Leise Zeilen unter den Zahlen: Fortschritt seit dem ersten Versuch und Pausen-Hinweis. */
function Insights({
  mirror,
  breakMinutes,
}: {
  mirror: ProgressMirror | null;
  breakMinutes: number | null;
}) {
  if (!mirror && breakMinutes === null) return null;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {mirror ? (
        <li data-mirror="" className="flex items-start gap-2">
          <TrendingUp aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
          <span>
            {t(
              mirror.kind === 'lesson'
                ? 'session.summary.mirrorLesson'
                : 'session.summary.mirrorDaily',
              {
                date: mirrorDate(mirror.firstAt),
                first: percentDown(mirror.first),
                now: percentDown(mirror.now),
              },
            )}
          </span>
        </li>
      ) : null}
      {breakMinutes !== null ? (
        <li data-break-hint="" className="flex items-start gap-2">
          <Coffee aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
          <span>{t('session.summary.breakHint', { minutes: breakMinutes })}</span>
        </li>
      ) : null}
    </ul>
  );
}

/** Prozentwert, der im Takt der Skala hochzählt; Screenreader lesen gleich den Endwert. */
function CountUpPercent({ value }: { value: number }) {
  const shown = useCountUp(value, DIAL_SWEEP_MS);
  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {shown} %
      </span>
      <span className="sr-only">{t('session.summary.percentSpoken', { value })}</span>
    </>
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
  extras = null,
  actions,
}: SessionSummaryViewProps) {
  const labeler = useLabeler();
  const passed = summary.passed;
  const scoreOk = summary.score >= passAt - 1e-9;
  const tempoOk = summary.tempoNeeded === null || summary.fastCorrect >= summary.tempoNeeded;
  const headline = graded
    ? passed
      ? t('session.summary.passed')
      : t('session.summary.failed')
    : t('session.summary.done');
  const celebrate = (!graded || passed) && summary.answered > 0;
  const perfect = celebrate && summary.correct === summary.answered;

  // Einmal pro Zusammenfassung ein kurzer Abschlusswirbel (ohne Tonhöhe) und ein Antippen.
  const cuePlayed = useRef(false);
  useEffect(() => {
    if (!celebrate || cuePlayed.current) return;
    cuePlayed.current = true;
    playCue('cueDone');
    haptic('done');
  }, [celebrate]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} />
      <div className="flex flex-col items-center gap-3 text-center">
        {/* Lektionsende: Der Sand legt sich einmal ruhig zur Figur dieser Lektion. Nicht
            bestanden bleibt die Figur halb fertig – ehrlich, aber ohne Drama. */}
        <span
          aria-hidden="true"
          className="relative flex size-56 items-center justify-center sm:size-64 short:size-40"
        >
          {/* Finale: Der Sand legt sich zur Figur, die Skala leuchtet bis zum Ergebnis auf (der
              helle Strich ist die Bestehensgrenze), dann kommt das Siegel. */}
          <PlateDial
            value={graded ? summary.score : summary.accuracy}
            threshold={graded ? passAt : undefined}
            thresholdMet={scoreOk}
            className="absolute inset-0 size-full"
          />
          <span className="absolute inset-[7.5%]">
            <SoundPlate
              figure={keyMode(title)}
              settled={celebrate ? 1 : 0.45}
              seed={hash32(`ende:${title}`)}
            />
          </span>
          <span
            className={cx(
              'finale-seal relative flex size-16 items-center justify-center rounded-full shadow-[0_0_0_4px_var(--plate),0_8px_24px_-6px_oklch(0.1_0.03_210/0.6)]',
              !graded || passed ? 'bg-success text-canvas' : 'bg-surface-3 text-warning',
            )}
          >
            {!graded || passed ? (
              <CircleCheck className="size-9" />
            ) : (
              <CircleDashed className="size-9" />
            )}
          </span>
        </span>
        <h2 className="text-[1.75rem] leading-tight font-bold tracking-tight" aria-live="polite">
          {headline}
        </h2>
        {perfect ? (
          <p className="ohrwerk-enter inline-flex items-center gap-1.5 font-medium text-success">
            <Sparkles aria-hidden="true" className="size-4" />
            {t('session.summary.perfect')}
          </p>
        ) : null}
        {graded ? (
          <>
            <ul className="flex flex-col items-start gap-1.5 text-sm">
              <Criterion
                ok={scoreOk}
                text={t('session.summary.scoreCriterion', {
                  value: percentDown(summary.score),
                  needed: percent(passAt),
                })}
              />
              {summary.tempoNeeded !== null ? (
                <Criterion
                  ok={tempoOk}
                  text={t('session.summary.tempoCriterion', {
                    fast: summary.fastCorrect,
                    total: summary.answered,
                    needed: summary.tempoNeeded,
                  })}
                />
              ) : null}
            </ul>
            {passed ? null : (
              <p className="text-muted">
                {scoreOk && !tempoOk
                  ? t('session.summary.tempoFailText')
                  : t('session.summary.failText')}
              </p>
            )}
          </>
        ) : null}
      </div>

      <StatGrid>
        <Stat
          label={graded ? t('session.summary.score') : t('session.summary.accuracy')}
          value={
            <CountUpPercent
              value={graded ? percentDown(summary.score) : percent(summary.accuracy)}
            />
          }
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
          label={t('session.summary.bestStreak')}
          value={String(summary.bestStreak)}
          hint={t('session.summary.bestStreakHint')}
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
      </StatGrid>

      {extras ? <Insights mirror={extras.mirror} breakMinutes={extras.breakMinutes} /> : null}

      {notices}

      {newItems.length > 0 && passed ? (
        <section
          aria-labelledby="summary-new"
          className="border-t-[0.5px] border-[var(--separator)] pt-4"
        >
          <h3 id="summary-new" className="text-sm font-medium text-muted">
            {t('session.summary.newItems')}
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {newItems.map((item, i) => (
              <li
                key={item}
                style={{ '--stagger': `${String(1100 + i * 70)}ms` } as CSSProperties}
                className="finale-stagger rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent"
              >
                {labeler.item(item)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {extras && extras.mistakes.length > 0 ? <MistakeReview mistakes={extras.mistakes} /> : null}

      <div data-summary-actions className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {actions}
      </div>
    </div>
  );
}
