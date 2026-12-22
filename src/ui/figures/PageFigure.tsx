import { cx } from '@/ui/cx';
import { cachedNodalPath } from './chladni';
import { AREA_FIGURES, type Area } from './page-figures';

/**
 * Große Klangfigur aus Sandkörnern im Seitenkopf, mit dem Rand der Platte. Rieselt beim Öffnen
 * der Seite von der Mitte aus ein (bei reduzierter Bewegung sofort da). Rein dekorativ.
 */
export function PageFigure({ area, className }: { area: Area; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cx('page-figure pointer-events-none block', className)}
    >
      <circle cx="50" cy="50" r="49.4" fill="none" stroke="currentColor" strokeWidth="0.35" />
      <path
        d={cachedNodalPath(AREA_FIGURES[area], 56)}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="0 2.3"
      />
    </svg>
  );
}
