import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { exerciseTitle } from '@/content/exercise-titles';
import { db, type AttemptRecord } from '@/data/db';
import { DIRECTIONS } from '@/exercises/intervals/items';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import type { BaseQuestion, ExerciseId } from '@/exercises/types';
import { certaintyShare } from '@/learning/certainty';
import { dayKey } from '@/learning/streak';
import { median, type TimingStats } from '@/theory/timing';
import { INTERVALS } from '@/theory/intervals';
import { buttonClasses, Card, ProgressBar, Select } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { useLabeler } from '@/ui/session/labels';
import { intervalTable, type Cell } from '@/ui/stats/aggregate';
import { BarChart } from '@/ui/stats/BarChart';
import { ConfusionHeatmap } from '@/ui/stats/ConfusionHeatmap';
import {
  confusionGrid,
  practicedExercises,
  timingHistory,
  weeklyHistory,
  weeklyReactionTime,
  type WeekValue,
} from '@/ui/stats/dashboard';
import { longDate, percent, secondsValue, shortDate } from '@/ui/stats/format';
import { StatGrid } from '@/ui/stats/StatGrid';
import { StatTile } from '@/ui/stats/StatTile';

const WEEKS = 12;

function weekAxis(week: string) {
  return { axis: shortDate(week), label: t('stats.weekLabel', { date: shortDate(week) }) };
}

function WeeksCards({ today }: { today: string }) {
  const days = useLiveQuery(() => db.daily.toArray(), []);
  const weeks = useMemo(() => (days ? weeklyHistory(days, today, WEEKS) : null), [days, today]);
  if (!weeks) return null;
  const current = weeks.at(-1)?.week;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={t('stats.weeksMinutes')} description={t('stats.weeksHint')}>
        <BarChart
          caption={t('stats.weeksMinutes')}
          labelHeader={t('stats.weekHeader')}
          valueHeader={t('stats.practiceTime')}
          minScale={30}
          current={current}
          data={weeks.map((w) => ({
            key: w.week,
            ...weekAxis(w.week),
            value: w.minutes,
            display: t('stats.minutes', { value: w.minutes }),
          }))}
        />
      </Card>
      <Card title={t('stats.weeksAccuracy')} description={t('stats.weeksHint')}>
        <BarChart
          caption={t('stats.weeksAccuracy')}
          labelHeader={t('stats.weekHeader')}
          valueHeader={t('stats.accuracy')}
          maxScale={1}
          current={current}
          data={weeks.map((w) => ({
            key: w.week,
            ...weekAxis(w.week),
            value: w.accuracy,
            display: w.accuracy === null ? t('stats.noData') : percent(w.accuracy),
          }))}
        />
      </Card>
    </div>
  );
}

function rtData(weeks: readonly WeekValue[]) {
  return weeks.map((w) => ({
    key: w.week,
    ...weekAxis(w.week),
    value: w.value,
    display:
      w.value === null ? t('stats.noData') : t('stats.seconds', { value: secondsValue(w.value) }),
  }));
}

function ExerciseCard({ attempts, today }: { attempts: AttemptRecord[]; today: string }) {
  const labeler = useLabeler();
  const practiced = useMemo(() => practicedExercises(attempts), [attempts]);
  const [chosen, setChosen] = useState<ExerciseId | null>(null);
  const exercise =
    chosen !== null && practiced.some((p) => p.exercise === chosen)
      ? chosen
      : (practiced[0]?.exercise ?? null);
  const own = useMemo(
    () => (exercise ? attempts.filter((a) => a.exercise === exercise) : []),
    [attempts, exercise],
  );
  const firstTries = own.filter((a) => !a.retry);
  const correct = firstTries.filter((a) => a.correct).length;
  const rts = useMemo(() => weeklyReactionTime(own, today, WEEKS), [own, today]);
  const medianRt = median(
    firstTries.flatMap((a) => (a.correct && a.rtMs !== null && a.rtMs > 0 ? [a.rtMs] : [])),
  );
  const grid = useMemo(() => (exercise ? confusionGrid(own, exercise) : null), [own, exercise]);
  // Sicherheit vor „Prüfen“ (D-137): nur bei Übungen mit Auswählen und Prüfen gemessen.
  const certainty = certaintyShare(own);

  return (
    <Card title={t('stats.exerciseTitle')} description={t('stats.exerciseHint')}>
      {exercise === null ? (
        <p className="text-sm text-muted">{t('stats.exerciseEmpty')}</p>
      ) : (
        <div className="flex flex-col gap-5">
          <Select
            label={t('stats.exerciseSelect')}
            value={exercise}
            onChange={setChosen}
            options={practiced.map((p) => ({
              value: p.exercise,
              label: t('stats.exerciseOption', {
                title: exerciseTitle(p.exercise),
                count: p.count,
              }),
            }))}
            className="max-w-md"
          />
          <StatGrid columns={certainty.correct > 0 ? 4 : 3}>
            <StatTile label={t('stats.exerciseAttempts')} value={String(firstTries.length)} />
            <StatTile
              label={t('stats.accuracy')}
              value={
                firstTries.length > 0 ? percent(correct / firstTries.length) : t('stats.noData')
              }
            />
            <StatTile
              label={t('stats.courseTempo')}
              value={
                medianRt === null
                  ? t('stats.noData')
                  : t('stats.seconds', { value: secondsValue(medianRt) })
              }
            />
            {certainty.correct > 0 ? (
              <StatTile
                label={t('stats.certainty')}
                value={percent(certainty.sure / certainty.correct)}
                hint={t('stats.certaintyHint', {
                  sure: certainty.sure,
                  correct: certainty.correct,
                })}
              />
            ) : null}
          </StatGrid>
          <section aria-labelledby="stats-rt">
            <h3 id="stats-rt" className="font-semibold">
              {t('stats.rtTitle')}
            </h3>
            <p className="mb-3 text-sm text-muted">{t('stats.rtHint')}</p>
            <BarChart
              caption={t('stats.rtTitle')}
              labelHeader={t('stats.weekHeader')}
              valueHeader={t('stats.rtHeader')}
              lowerIsBetter
              current={rts.at(-1)?.week}
              data={rtData(rts)}
            />
          </section>
          {grid ? (
            <section aria-labelledby="stats-confusion">
              <h3 id="stats-confusion" className="font-semibold">
                {t('stats.confusionTitle')}
              </h3>
              {grid.items.length > 0 ? (
                <>
                  <p className="mb-3 text-sm text-muted">{t('stats.confusionHint')}</p>
                  <ConfusionHeatmap
                    grid={grid}
                    label={(item) => labeler.item(item)}
                    caption={`${t('stats.confusionTitle')}: ${exerciseTitle(exercise)}`}
                  />
                </>
              ) : (
                <p className="text-sm text-muted">{t('stats.confusionNone')}</p>
              )}
            </section>
          ) : null}
        </div>
      )}
    </Card>
  );
}

function CellValue({ cell }: { cell: Cell | undefined }) {
  if (!cell || cell.asked === 0) return <span className="text-muted">{t('stats.noData')}</span>;
  const ratio = cell.correct / cell.asked;
  return (
    <span className="flex flex-col items-end gap-1">
      <span>
        {percent(ratio)} <span className="text-muted">({cell.asked})</span>
      </span>
      {/* Feste Breite: In der rechtsbündigen Spalte hätte der Balken sonst die Breite 0 (D-138). */}
      <span aria-hidden="true" className="block w-16">
        <ProgressBar
          value={ratio * 100}
          label={percent(ratio)}
          tone={ratio >= 0.8 ? 'success' : 'accent'}
          className="h-1"
        />
      </span>
    </span>
  );
}

function IntervalCard({ attempts }: { attempts: AttemptRecord[] }) {
  const names = useNoteNames();
  const table = useMemo(() => intervalTable(attempts), [attempts]);
  const rows = INTERVALS.filter((iv) => table.has(iv.id));
  if (rows.length === 0) return null;
  return (
    <Card title={t('stats.byInterval')} description={t('stats.byIntervalHint')}>
      {/* Auf schmalen Bildschirmen seitlich scrollbar, dann auch per Tastatur erreichbar. */}
      <div
        role="region"
        aria-label={t('stats.byInterval')}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="relative -mx-2 overflow-x-auto"
      >
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b-[0.5px] border-[var(--separator)] text-muted">
              <th scope="col" className="px-2 py-2 text-left font-medium">
                {t('stats.interval')}
              </th>
              {DIRECTIONS.map((d) => (
                <th key={d} scope="col" className="px-2 py-2 text-right font-medium">
                  {t(`directions.${d}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((iv) => {
              const row = table.get(iv.id);
              return (
                <tr
                  key={iv.id}
                  className="border-b-[0.5px] border-[var(--separator)] last:border-0"
                >
                  <th scope="row" className="px-2 py-2 text-left font-medium">
                    {names.interval(iv.id)}
                  </th>
                  {DIRECTIONS.map((d) => (
                    <td key={d} className="px-2 py-2 text-right">
                      <CellValue cell={row?.[d]} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ThresholdCard() {
  const thresholds = useLiveQuery(
    () => db.measurements.where('kind').equals('pitchThreshold').sortBy('at'),
    [],
  );
  if (!thresholds) return null;
  const shown = thresholds.slice(-WEEKS);
  return (
    <Card title={t('stats.thresholdTitle')} description={t('stats.thresholdHint')}>
      {shown.length === 0 ? (
        <p className="text-sm text-muted">{t('threshold.historyEmpty')}</p>
      ) : (
        <BarChart
          caption={t('stats.thresholdTitle')}
          labelHeader={t('stats.thresholdHeader')}
          valueHeader={t('stats.threshold')}
          lowerIsBetter
          minScale={20}
          current={String(shown.at(-1)?.id)}
          data={shown.map((m) => ({
            key: String(m.id),
            axis: shortDate(m.at),
            label: longDate(m.at),
            value: m.value,
            display: t('stats.thresholdValue', { value: Math.round(m.value) }),
          }))}
        />
      )}
      <Link to="/ueben/hoerschwelle" className={cx(buttonClasses('secondary'), 'mt-4')}>
        {t('stats.thresholdLink')}
      </Link>
    </Card>
  );
}

function tapStats(attempt: AttemptRecord): TimingStats | null {
  if (!hasExercise(attempt.exercise)) return null;
  const logic = exerciseLogic(attempt.exercise);
  if (!logic.tapReview) return null;
  try {
    return logic.tapReview(attempt.question as BaseQuestion, attempt.answer)?.stats ?? null;
  } catch {
    // Ältere oder beschädigte Einträge überspringen.
    return null;
  }
}

function TimingCard({ attempts, today }: { attempts: AttemptRecord[]; today: string }) {
  const weeks = useMemo(() => {
    const tapped = attempts.filter(
      (a) => a.exercise.startsWith('rhythm.') && hasExercise(a.exercise),
    );
    return timingHistory(tapped, tapStats, today, WEEKS);
  }, [attempts, today]);
  const latest = [...weeks].reverse().find((w) => w.meanMs !== null);
  const empty = weeks.every((w) => w.count === 0);
  const mean = latest?.meanMs ?? null;
  return (
    <Card title={t('stats.timingTitle')} description={t('stats.timingHint')}>
      {empty ? (
        <p className="text-sm text-muted">{t('stats.timingEmpty')}</p>
      ) : (
        <>
          {mean !== null ? (
            <p className="mb-3 font-medium">
              {Math.abs(mean) < 5
                ? t('stats.timingOn')
                : mean < 0
                  ? t('stats.timingRush', { ms: Math.round(-mean) })
                  : t('stats.timingDrag', { ms: Math.round(mean) })}
            </p>
          ) : null}
          <BarChart
            caption={t('stats.timingTitle')}
            labelHeader={t('stats.weekHeader')}
            valueHeader={t('stats.timingHeader')}
            lowerIsBetter
            minScale={40}
            current={weeks.at(-1)?.week}
            data={weeks.map((w) => ({
              key: w.week,
              ...weekAxis(w.week),
              value: w.sdMs,
              display:
                w.sdMs === null ? t('stats.noData') : t('stats.ms', { value: Math.round(w.sdMs) }),
            }))}
          />
        </>
      )}
    </Card>
  );
}

/** Reiter „Details“: Wochenverlauf, einzelne Übungen, Intervalle, Hörschwelle, Timing. */
export function DetailsTab() {
  const today = dayKey(new Date());
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  return (
    <div className="flex flex-col gap-6">
      <WeeksCards today={today} />
      {attempts ? <ExerciseCard attempts={attempts} today={today} /> : null}
      {attempts ? <IntervalCard attempts={attempts} /> : null}
      <ThresholdCard />
      {attempts ? <TimingCard attempts={attempts} today={today} /> : null}
    </div>
  );
}
