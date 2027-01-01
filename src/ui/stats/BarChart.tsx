import { ChevronRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { t } from '@/content/i18n';
import { Figures } from '@/ui/components/Figures';
import { cx } from '@/ui/cx';
import { fitFont } from '@/ui/text-fit';

export interface BarDatum {
  key: string;
  /** Kurze Achsenbeschriftung („Mo“, „14.12.“). */
  axis: string;
  /** Volle Beschriftung für Tooltip und Tabelle. */
  label: string;
  /** Wert oder null ohne Daten (dann keine Säule). */
  value: number | null;
  /** Formatierter Wert („12 min“). */
  display: string;
}

export interface BarChartProps {
  data: readonly BarDatum[];
  /** Überschrift der Tabellenansicht. */
  caption: string;
  labelHeader: string;
  valueHeader: string;
  /** Untergrenze der Skala, damit kleine Werte nicht riesig wirken. */
  minScale?: number;
  /** Feste Obergrenze der Skala (z. B. 1 für Anteile). */
  maxScale?: number;
  /** Hervorgehobener Eintrag (z. B. heute oder diese Woche). */
  current?: string;
  /** Kleiner ist besser (Reaktionszeit, Streuung): beschriftet das Minimum statt des Maximums. */
  lowerIsBetter?: boolean;
}

const PLOT_HEIGHT = 112;
/**
 * Platz über der höchsten Säule für ihren Wert (in schmalen Säulen zwei Zeilen) und unter der
 * Grundlinie für die Achse. In rem, denn beide Beschriftungen wachsen mit der Textgröße; in px
 * schob großer Text die Säulen über den Rand bis auf „Werte als Tabelle“.
 */
const LABEL_ROOM = '2.25rem';
const AXIS_ROOM = '1.5rem';
/** Abstand zwischen den Säulen (gap-0.5). */
const GAP = '0.125rem';

/**
 * Säulendiagramm mit einer Reihe in der Akzentfarbe. Beschriftet sind nur der beste und der
 * aktuelle Wert; alle Werte zeigt der Tooltip und die aufklappbare Tabelle. Ein Wert bleibt in
 * der Breite seiner Säule und bricht dort notfalls um („36“ über „min“), damit er nie über die
 * Nachbarsäule oder einen anderen Wert ragt (D-138); nur ein einzelnes Wort darf um ein Haar
 * breiter sein als eine sehr schmale Säule (D-151).
 */
export function BarChart({
  data,
  caption,
  labelHeader,
  valueHeader,
  minScale = 0,
  maxScale,
  current,
  lowerIsBetter = false,
}: BarChartProps) {
  if (data.length === 0) return null;
  const values = data.flatMap((d) => (d.value !== null && d.value > 0 ? [d.value] : []));
  const scale = maxScale ?? Math.max(minScale, ...values, 1e-9);
  const best = values.length > 0 ? (lowerIsBetter ? Math.min : Math.max)(...values) : null;
  const bestKey = data.find((d) => d.value === best)?.key;
  // Bei vielen Säulen nur jede dritte Achse beschriften (immer die letzte).
  const step = data.length > 8 ? 3 : 1;
  // Ein Wert bleibt in seiner Säule, eine Achsenbeschriftung in den Säulen bis zur nächsten. Werden
  // sie dafür zu schmal (viele Säulen, kleines Handy, große Schrift), wird die Schrift kleiner,
  // statt mitten in „min“ zu brechen – aber nie unter 10 px. Ist eine Säule selbst dafür zu schmal
  // (12 Säulen auf 320 px mit 150 % Schrift), steht „min“ ganz und ragt mittig um ein Haar in die
  // Lücken daneben; vorher brach es als „mi“ über „n“.
  const column = 100 / data.length;

  return (
    <>
      <div
        aria-hidden="true"
        className="@container relative"
        style={{ height: `calc(${String(PLOT_HEIGHT)}px + ${LABEL_ROOM} + ${AXIS_ROOM})` }}
      >
        <div className="absolute inset-x-0 bottom-6 border-t-[0.5px] border-[var(--separator)]" />
        <ol
          className="absolute inset-0 grid gap-0.5"
          style={{ gridTemplateColumns: `repeat(${String(data.length)}, minmax(0, 1fr))` }}
        >
          {data.map((d, i) => {
            const isCurrent = d.key === current;
            const showValue = d.value !== null && d.value > 0 && (isCurrent || d.key === bestKey);
            const height =
              d.value !== null && d.value > 0
                ? Math.max(4, (Math.min(d.value, scale) / scale) * PLOT_HEIGHT)
                : 0;
            const showAxis = (data.length - 1 - i) % step === 0;
            return (
              <li
                key={d.key}
                className="group relative flex flex-col items-center justify-end pb-6"
              >
                {showValue ? (
                  <span
                    className="mb-1 text-center text-[length:clamp(10px,var(--fit),0.75rem)] leading-tight font-medium text-fg"
                    style={fitVar(d.display, column, 'medium')}
                  >
                    {d.display}
                  </span>
                ) : null}
                <span
                  className={cx(
                    'w-full max-w-6 rounded-t bg-accent transition-opacity',
                    current !== undefined && !isCurrent && 'opacity-80',
                  )}
                  style={{ height: `${String(height)}px` }}
                />
                {showAxis ? (
                  <span
                    className={cx(
                      'absolute bottom-0 text-[length:clamp(10px,var(--fit),0.75rem)] whitespace-nowrap',
                      isCurrent ? 'font-semibold text-fg' : 'text-muted',
                    )}
                    style={fitVar(d.axis, column * step, 'semibold')}
                  >
                    {d.axis}
                  </span>
                ) : null}
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-control border-[0.5px] border-[var(--glass-edge)] bg-surface-2 px-2 py-1 text-xs whitespace-nowrap text-fg shadow-card group-hover:block">
                  {d.label}: {d.value === null ? t('stats.noData') : d.display}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <details className="group/table mt-2 text-sm">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 py-1 text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden="true"
            className="size-4 transition-transform group-open/table:rotate-90"
          />
          {t('stats.tableToggle')}
        </summary>
        <table className="mt-2 w-full">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b-[0.5px] border-[var(--separator)] text-muted">
              <th scope="col" className="py-1.5 pr-2 text-left font-medium">
                {labelHeader}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {valueHeader}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-b-[0.5px] border-[var(--separator)] last:border-0">
                <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                  {d.label}
                </th>
                <td className="py-1.5 text-right">
                  {d.value === null ? t('stats.noData') : <Figures>{d.display}</Figures>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

/** Obergrenze für eine Beschriftung, die in `share` Prozent der Breite passen soll. */
function fitVar(text: string, share: number, weight: 'medium' | 'semibold'): CSSProperties {
  return { '--fit': fitFont(text, { share, room: GAP, weight }) } as CSSProperties;
}
