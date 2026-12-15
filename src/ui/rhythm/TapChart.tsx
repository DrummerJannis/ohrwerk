import { useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import type { TapReview } from '@/exercises/types';
import { cx } from '@/ui/cx';
import { signedMs } from './format';

export interface TapChartProps {
  review: TapReview;
  /** Kurzfassung für Screenreader (steht auch unter der Grafik). */
  summary: string;
}

const HEIGHT = 176;
const MARGIN = { top: 14, right: 14, bottom: 22, left: 64 };

/** Skala in ms: mindestens ±100, in 50er-Schritten, höchstens ±300. */
function rangeMs(review: TapReview): number {
  let max = review.tolerance * 1000 * 1.6;
  for (const lane of review.lanes) {
    for (const p of lane.alignment.pairs) max = Math.max(max, Math.abs(p.offset) * 1000);
  }
  return Math.min(300, Math.max(100, Math.ceil(max / 50) * 50));
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Abweichung jedes Tipps vom Schlag über die Zeit: oben zu früh, unten zu spät, grünes Band =
 * getroffen. Verpasste Einsätze als Ring auf der Mittellinie, überzählige Tipps als Strich oben.
 */
export function TapChart({ review, summary }: TapChartProps) {
  const { ref, width } = useWidth();
  const range = rangeMs(review);
  const plotW = Math.max(10, width - MARGIN.left - MARGIN.right);
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const span = Math.max(0.001, review.until - review.from);
  const x = (time: number) => MARGIN.left + ((time - review.from) / span) * plotW;
  const y = (ms: number) =>
    MARGIN.top + plotH / 2 + (Math.max(-range, Math.min(range, ms)) / range) * (plotH / 2);
  const tolMs = review.tolerance * 1000;
  const meanMs = review.stats?.meanMs ?? null;
  const twoHands = review.lanes.length > 1;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium text-muted">{t('session.tap.chart')}</figcaption>
      <div ref={ref} className="w-full">
        {width > 0 ? (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={t('session.tap.chartLabel', { summary })}
            className="block"
          >
            {/* Toleranzband um die Mittellinie. */}
            <rect
              x={MARGIN.left}
              y={y(-tolMs)}
              width={plotW}
              height={y(tolMs) - y(-tolMs)}
              className="fill-success-soft"
            />
            {review.beats.map((b) => (
              <line
                key={`b${String(b)}`}
                x1={x(b)}
                x2={x(b)}
                y1={MARGIN.top}
                y2={MARGIN.top + plotH}
                className="stroke-border"
                strokeWidth={1}
              />
            ))}
            {review.bars.map((b) => (
              <line
                key={`t${String(b)}`}
                x1={x(b)}
                x2={x(b)}
                y1={MARGIN.top}
                y2={MARGIN.top + plotH}
                className="stroke-border-strong"
                strokeWidth={1.5}
              />
            ))}
            <line
              x1={MARGIN.left}
              x2={MARGIN.left + plotW}
              y1={y(0)}
              y2={y(0)}
              className="stroke-muted"
              strokeWidth={1}
            />
            {/* Achsenbeschriftung: oben zu früh, unten zu spät (Wort und Wert je eine Zeile). */}
            <text
              x={MARGIN.left - 8}
              y={MARGIN.top + 8}
              textAnchor="end"
              className="fill-muted text-[11px]"
            >
              {t('session.tap.early')}
            </text>
            <text
              x={MARGIN.left - 8}
              y={MARGIN.top + 21}
              textAnchor="end"
              className="fill-muted text-[11px] tabular-nums"
            >
              {signedMs(-range)} ms
            </text>
            <text
              x={MARGIN.left - 8}
              y={y(0) + 4}
              textAnchor="end"
              className="fill-muted text-[11px] tabular-nums"
            >
              0 ms
            </text>
            <text
              x={MARGIN.left - 8}
              y={MARGIN.top + plotH - 13}
              textAnchor="end"
              className="fill-muted text-[11px] tabular-nums"
            >
              {signedMs(range)} ms
            </text>
            <text
              x={MARGIN.left - 8}
              y={MARGIN.top + plotH}
              textAnchor="end"
              className="fill-muted text-[11px]"
            >
              {t('session.tap.late')}
            </text>
            {meanMs !== null ? (
              <g>
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + plotW}
                  y1={y(meanMs)}
                  y2={y(meanMs)}
                  className="stroke-accent"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
              </g>
            ) : null}
            {review.lanes.map((lane, laneIndex) => (
              <g key={laneIndex}>
                {lane.alignment.missed.map((i) => (
                  <circle
                    key={`m${String(i)}`}
                    cx={x(lane.targets[i] ?? 0)}
                    cy={y(0)}
                    r={5.5}
                    className="fill-none stroke-danger"
                    strokeWidth={2}
                  />
                ))}
                {lane.alignment.extra.map((i) => (
                  <line
                    key={`e${String(i)}`}
                    x1={x(lane.taps[i] ?? 0)}
                    x2={x(lane.taps[i] ?? 0)}
                    y1={MARGIN.top}
                    y2={MARGIN.top + 12}
                    className="stroke-danger"
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                ))}
                {lane.alignment.pairs.map((p) => {
                  const ms = p.offset * 1000;
                  const inside = Math.abs(p.offset) <= review.tolerance;
                  const cls = cx(inside ? 'fill-success' : 'fill-warning', 'stroke-surface');
                  return laneIndex === 1 ? (
                    <rect
                      key={`p${String(p.targetIndex)}`}
                      x={x(p.target) - 5}
                      y={y(ms) - 5}
                      width={10}
                      height={10}
                      className={cls}
                      strokeWidth={2}
                    />
                  ) : (
                    <circle
                      key={`p${String(p.targetIndex)}`}
                      cx={x(p.target)}
                      cy={y(ms)}
                      r={5.5}
                      className={cls}
                      strokeWidth={2}
                    />
                  );
                })}
              </g>
            ))}
            {/* Mittelwert-Beschriftung zuletzt, damit kein Punkt sie verdeckt. */}
            {meanMs !== null ? (
              <text
                x={MARGIN.left + plotW - 4}
                y={y(meanMs) + (meanMs < 0 ? -5 : 13)}
                textAnchor="end"
                className="fill-fg stroke-surface text-[11px] font-medium"
                strokeWidth={4}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {t('session.tap.mean', { value: signedMs(meanMs) })}
              </text>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: HEIGHT }} />
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full bg-success" />
          {t('session.tap.legendHit')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full bg-warning" />
          {t('session.tap.legendOff')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border-2 border-danger" />
          {t('session.tap.legendMissed')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-1 rounded-full bg-danger" />
          {t('session.tap.legendExtra')}
        </li>
        {twoHands ? (
          <>
            <li className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-full bg-muted" />
              {t('session.tap.handLeft')}
            </li>
            <li className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 bg-muted" />
              {t('session.tap.handRight')}
            </li>
          </>
        ) : null}
      </ul>
    </figure>
  );
}
