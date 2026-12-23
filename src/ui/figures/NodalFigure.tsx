import type { CSSProperties } from 'react';
import { cx } from '@/ui/cx';
import { cachedNodalPath, type PlateMode } from './chladni';

export interface NodalFigureProps {
  mode: PlateMode;
  /** Körnig (gepunktete Linie, ab etwa 40 px) oder als feine Linie (kleine Zeichen). */
  grain?: boolean;
  /**
   * Die Linien zeichnen sich einmal von selbst (gleichzeitig mit dem Sand auf der Platte).
   * Strichstärke dann in Figur-Einheiten (`traceWidth`, Breite 100).
   */
  trace?: boolean;
  traceWidth?: number;
  className?: string;
  style?: CSSProperties;
}

/** Klangfigur als SVG-Zeichen (Knotenlinien), Farbe aus `currentColor`. Rein dekorativ. */
export function NodalFigure({
  mode,
  grain = false,
  trace = false,
  traceWidth = 1.6,
  className,
  style,
}: NodalFigureProps) {
  if (trace) {
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className={cx('figure-trace block', className)}
        style={style}
      >
        <path
          d={cachedNodalPath(mode, 30)}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={traceWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cx('block', className)} style={style}>
      <path
        d={cachedNodalPath(mode, grain ? 34 : 26)}
        fill="none"
        stroke="currentColor"
        strokeWidth={grain ? 3 : 1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={grain ? '0 5' : undefined}
        vectorEffect={grain ? undefined : 'non-scaling-stroke'}
      />
    </svg>
  );
}
