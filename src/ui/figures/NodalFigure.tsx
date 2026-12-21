import { cx } from '@/ui/cx';
import { cachedNodalPath, type PlateMode } from './chladni';

export interface NodalFigureProps {
  mode: PlateMode;
  /** Körnig (gepunktete Linie, ab etwa 40 px) oder als feine Linie (kleine Zeichen). */
  grain?: boolean;
  className?: string;
}

/** Klangfigur als SVG-Zeichen (Knotenlinien), Farbe aus `currentColor`. Rein dekorativ. */
export function NodalFigure({ mode, grain = false, className }: NodalFigureProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cx('block', className)}>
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
