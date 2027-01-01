import { useLiveQuery } from 'dexie-react-hooks';
import { CirclePause, Clock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { t } from '@/content/i18n';
import { exerciseTitle } from '@/content/exercise-titles';
import { db } from '@/data/db';
import { Button, Card, ProgressBar, SegmentedControl, Select } from '@/ui/components';
import { courseById } from '@/ui/learn/catalog';
import { useLabeler } from '@/ui/session/labels';
import {
  cardRows,
  itemStats,
  sortCardRows,
  type CardRow,
  type CardSort,
} from '@/ui/stats/dashboard';
import { percent, relativeDay, shortDate } from '@/ui/stats/format';

const PAGE = 50;
const ALL = 'alle';
const NONE = 'ohne';

function dueText(row: CardRow, now: number): string {
  if (row.paused) return t('stats.cardPaused');
  if (row.isDue) return t('stats.cardDueNow');
  return t('stats.cardDue', { value: relativeDay(row.due, now) });
}

function CardItem({ row, now }: { row: CardRow; now: number }) {
  const labeler = useLabeler();
  const name = labeler.item(row.item);
  const rate = row.rate === null ? t('stats.cardNoRate') : percent(row.rate);
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block font-medium hyphenate">{name}</span>
          <span className="block text-sm text-muted">{exerciseTitle(row.exercise)}</span>
        </span>
        <span className="shrink-0 text-right text-sm">
          <span className="sr-only">{t('stats.accuracy')}: </span>
          {rate}
        </span>
      </div>
      {row.rate !== null ? (
        <span aria-hidden="true" className="mt-1.5 block">
          <ProgressBar
            value={row.rate * 100}
            label={rate}
            tone={row.rate >= 0.85 ? 'success' : 'accent'}
            className="h-1.5"
          />
        </span>
      ) : null}
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span>
          {row.lastReview === null
            ? t('stats.cardNever')
            : t('stats.cardLast', { value: shortDate(row.lastReview) })}
        </span>
        <span
          className={
            row.isDue
              ? 'inline-flex items-center gap-1 font-medium text-fg'
              : 'inline-flex items-center gap-1'
          }
        >
          {row.paused ? (
            <CirclePause aria-hidden="true" className="size-4" />
          ) : row.isDue ? (
            <Clock aria-hidden="true" className="size-4" />
          ) : null}
          {dueText(row, now)}
        </span>
      </p>
    </li>
  );
}

/** Reiter „Karten“: jede Lernkarte mit Trefferquote, letzter Wiederholung und Fälligkeit. */
export function CardsTab() {
  const [now] = useState(() => Date.now());
  const [course, setCourse] = useState<string>(ALL);
  const [sort, setSort] = useState<CardSort>('due');
  const [limit, setLimit] = useState(PAGE);
  const data = useLiveQuery(async () => {
    const [cards, attempts] = await Promise.all([db.cards.toArray(), db.attempts.toArray()]);
    return { cards, attempts };
  }, []);
  const rows = useMemo(
    () => (data ? cardRows(data.cards, itemStats(data.attempts), now) : null),
    [data, now],
  );
  const courses = useMemo(() => {
    if (!rows) return [];
    const ids = [...new Set(rows.map((r) => r.courseId ?? NONE))];
    return ids
      .map((id) => ({
        value: id,
        label: id === NONE ? t('stats.cardsOther') : (courseById(id)?.title ?? id),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'de'));
  }, [rows]);
  const filtered = useMemo(() => {
    if (!rows) return [];
    const chosen = course === ALL ? rows : rows.filter((r) => (r.courseId ?? NONE) === course);
    return sortCardRows(chosen, sort);
  }, [rows, course, sort]);

  if (!rows) return null;
  if (rows.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">{t('stats.cardsNone')}</p>
      </Card>
    );
  }
  const due = filtered.filter((r) => r.isDue).length;
  const paused = filtered.filter((r) => r.paused).length;
  const shown = filtered.slice(0, limit);
  const rest = filtered.length - shown.length;

  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <Select
          label={t('stats.cardsFilter')}
          value={course}
          onChange={(value) => {
            setCourse(value);
            setLimit(PAGE);
          }}
          options={[{ value: ALL, label: t('stats.cardsAll') }, ...courses]}
          className="sm:w-64"
        />
        <SegmentedControl
          label={t('stats.cardsSort')}
          value={sort}
          onChange={setSort}
          options={[
            { value: 'due', label: t('stats.sortDue') },
            { value: 'weak', label: t('stats.sortWeak') },
            { value: 'recent', label: t('stats.sortRecent') },
          ]}
          className="sm:flex-1"
        />
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {t('stats.cardsSummary', { total: filtered.length, due, paused })}
      </p>
      {filtered.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{t('stats.cardsFilterEmpty')}</p>
      ) : (
        <ul className="mt-2 divide-y-[0.5px] divide-[var(--separator)]">
          {shown.map((row) => (
            <CardItem key={row.item} row={row} now={now} />
          ))}
        </ul>
      )}
      {rest > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted">
            {t('stats.cardsShown', { shown: shown.length, total: filtered.length })}
          </span>
          <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE)}>
            {t('stats.cardsMore', { count: Math.min(PAGE, rest) })}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
