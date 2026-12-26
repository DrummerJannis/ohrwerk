import { t } from '@/content/i18n';
import type { ItemKey } from '@/exercises/types';
import { cx } from '@/ui/cx';
import type { ConfusionGrid } from './dashboard';

/** Vier Stufen eines Farbtons (Akzent, gemischt mit der Kartenfläche). */
const LEVELS = [15, 30, 55, 100] as const;

function level(count: number, max: number): number {
  if (count <= 0 || max <= 0) return -1;
  return Math.min(LEVELS.length - 1, Math.ceil((count / max) * LEVELS.length) - 1);
}

function background(index: number): string | undefined {
  const mix = LEVELS[index];
  return mix === undefined
    ? undefined
    : `color-mix(in oklab, var(--accent) ${String(mix)}%, var(--surface))`;
}

export interface ConfusionHeatmapProps {
  grid: ConfusionGrid;
  label: (item: ItemKey) => string;
  caption: string;
}

/**
 * Verwechslungsraster: Zeilen = was erklang, Spalten = was geantwortet wurde. Jede Zelle
 * zeigt die Anzahl als Zahl; die Farbe verstärkt nur (ein Farbton, hell nach kräftig).
 * Die Zeilennamen brechen auf zwei Zeilen um, statt das Raster breit zu machen, und bleiben
 * beim seitlichen Wischen stehen: Auf kleinen Handys mit großer Schrift passt nur ein Teil der
 * Spalten daneben, und ohne Namen wüsste man nicht mehr, welche Zeile welche ist (D-151).
 */
export function ConfusionHeatmap({ grid, label, caption }: ConfusionHeatmapProps) {
  const labels = grid.items.map(label);
  return (
    <>
      <div
        role="region"
        aria-label={caption}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="relative -mx-2 overflow-x-auto px-2"
      >
        <table className="border-separate border-spacing-0.5 text-sm tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-[1] bg-surface p-1 align-bottom text-xs text-muted">
                <span className="block">{t('stats.confusionGiven')} →</span>
                <span className="block">{t('stats.confusionHeard')} ↓</span>
              </td>
              {grid.items.map((item, i) => (
                <th key={item} scope="col" className="h-40 w-9 p-0 align-bottom font-medium">
                  <span
                    title={labels[i]}
                    className="mx-auto block max-h-40 rotate-180 overflow-hidden pb-1 text-xs text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]"
                  >
                    {labels[i]}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.cells.map((row, r) => (
              <tr key={grid.items[r]}>
                <th
                  scope="row"
                  className="sticky left-0 z-[1] bg-surface py-1 pr-2 text-left text-xs leading-tight font-medium"
                >
                  <span className="block max-w-[13ch] hyphenate sm:max-w-none">{labels[r]}</span>
                </th>
                {row.map((count, c) => {
                  const idx = level(count, grid.max);
                  const strong = idx === LEVELS.length - 1;
                  return (
                    <td
                      key={grid.items[c]}
                      className={cx(
                        'size-9 rounded text-center',
                        r === c && 'text-muted',
                        strong ? 'font-semibold text-accent-fg' : 'text-fg',
                        idx < 0 && r !== c && 'bg-surface-2/60',
                      )}
                      style={{ background: background(idx) }}
                    >
                      {r === c ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="sr-only">{t('stats.confusionSame')}</span>
                        </>
                      ) : count > 0 ? (
                        count
                      ) : (
                        <span className="sr-only">0</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {t('stats.legendFew')}
          {LEVELS.map((_, i) => (
            <span
              key={i}
              className="inline-block size-4 rounded-sm border border-border"
              style={{ background: background(i) }}
            />
          ))}
          {t('stats.legendMany')}
        </span>
        {grid.shown < grid.total ? (
          <span>{t('stats.confusionMore', { shown: grid.shown, total: grid.total })}</span>
        ) : null}
      </div>
    </>
  );
}
