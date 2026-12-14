import { Delete } from 'lucide-react';
import { useMemo } from 'react';
import { t } from '@/content/i18n';
import { cellFitsAt, groupBars } from '@/exercises/rhythm/dictation';
import { rhythmScore, type Score } from '@/theory/notation';
import { cellDef, meterDef, meterSlots, nextSlot, SLOT_TICKS } from '@/theory/rhythm';
import { Button } from '@/ui/components';
import { cx } from '@/ui/cx';
import { Notation } from '@/ui/notation/Notation';

export interface RhythmBuilderProps {
  meter: string;
  bars: number;
  palette: readonly string[];
  cells: readonly string[];
  onAdd: (id: string) => void;
  onUndo: () => void;
  labelOf: (id: string) => string;
  /** Nach der Antwort: Lösung und Antwort als Notenbild. */
  review: { solution: Score; answer: Score | null } | null;
  debugNext?: string | null;
}

/** Breite eines Bausteins auf dem Knopf (Pixel). */
const CELL_WIDTH = 78;
const CELL_SCALE = 0.72;

function cellScore(meter: string, id: string): Score {
  return { ...rhythmScore({ meter, bars: [[id]] }, { time: false }), end: 'none' };
}

/** Zählzeit (1-basiert) am Platz `index`, z. B. bei 6/8 Gruppe 2 = Achtel 4. */
function beatLabel(meter: string, index: number): number {
  const def = meterDef(meter);
  if (def.den === 4) return index + 1;
  const ticks = meterSlots(def)
    .slice(0, index)
    .reduce((sum, slot) => sum + SLOT_TICKS[slot], 0);
  return ticks / 420 + 1;
}

/** Rhythmusdiktat: Bausteine der Reihe nach antippen, Notenbild wächst mit. */
export function RhythmBuilder({
  meter,
  bars,
  palette,
  cells,
  onAdd,
  onUndo,
  labelOf,
  review,
  debugNext = null,
}: RhythmBuilderProps) {
  const next = nextSlot(meter, cells, bars);
  const done = next === null;
  const built = useMemo(
    (): Score | null =>
      cells.length > 0
        ? { ...rhythmScore({ meter, bars: groupBars(meter, cells) }), end: done ? 'final' : 'none' }
        : null,
    [meter, cells, done],
  );
  const scores = useMemo(
    () => new Map(palette.map((id) => [id, cellScore(meter, id)])),
    [meter, palette],
  );

  if (review) {
    return (
      <div className="flex flex-col gap-4">
        <figure className="flex flex-col gap-1">
          <figcaption className="text-sm font-medium text-muted">
            {t('session.rhythmCorrect')}
          </figcaption>
          <Notation score={review.solution} label={t('session.rhythmSolutionStaff')} />
        </figure>
        {review.answer ? (
          <figure className="flex flex-col gap-1">
            <figcaption className="text-sm font-medium text-muted">
              {t('session.rhythmBuilt')}
            </figcaption>
            <Notation score={review.answer} label={t('session.rhythmStaff')} />
          </figure>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-card border border-border bg-surface p-3">
        <div className="mb-1 flex items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            {next
              ? t('session.rhythmEmpty', { bar: next.bar + 1, beat: beatLabel(meter, next.index) })
              : t('session.rhythmDone')}
          </p>
          <Button
            size="sm"
            variant="ghost"
            icon={<Delete />}
            onClick={onUndo}
            disabled={cells.length === 0}
            aria-keyshortcuts="Backspace"
          >
            {t('session.rhythmUndo')}
          </Button>
        </div>
        {built ? (
          <Notation score={built} label={t('session.rhythmStaff')} />
        ) : (
          <div className="h-20" aria-hidden="true" />
        )}
      </div>

      <div
        role="group"
        aria-label={t('session.rhythmPalette')}
        className="flex flex-wrap justify-center gap-2"
      >
        {palette.map((id, index) => {
          const fits = next !== null && cellFitsAt(meter, next.index, id);
          const span = cellDef(id).span;
          return (
            <button
              key={id}
              type="button"
              disabled={!fits}
              onClick={() => onAdd(id)}
              aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
              data-cell={id}
              data-correct={debugNext === id ? 'true' : undefined}
              className={cx(
                'relative flex min-h-16 items-center justify-center rounded-control border border-border bg-surface-2 px-1 transition-colors duration-150',
                fits ? 'hover:border-accent hover:bg-accent-soft' : 'opacity-35',
              )}
            >
              {index < 9 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1 left-1.5 hidden font-mono text-[0.625rem] text-muted [@media(pointer:fine)]:block"
                >
                  {index + 1}
                </span>
              ) : null}
              <span className="sr-only">{labelOf(id)}</span>
              <Notation
                score={scores.get(id) ?? cellScore(meter, id)}
                width={Math.round(CELL_WIDTH * Math.min(span, 2) * (span > 1 ? 0.8 : 1))}
                scale={CELL_SCALE}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
