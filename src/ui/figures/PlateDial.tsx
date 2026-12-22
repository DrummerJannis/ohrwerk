import { cx } from '@/ui/cx';

const TICKS = 60;
/** So lange läuft das Aufleuchten: etwa so lange, wie sich der Sand in die Figur legt. */
export const DIAL_SWEEP_MS = 1000;

export interface PlateDialProps {
  /** Anteil, der messingfarben leuchtet (0–1), von oben im Uhrzeigersinn. */
  value: number;
  /** Lange Striche als Anteile (0 = oben), etwa die Abschnitte des Tagesziels. */
  marks?: readonly number[];
  /** Bestehensgrenze als Anteil: ein Strich bis an die Platte heran. */
  threshold?: number;
  /** Grenze erreicht? Dann trägt ihr Strich die Erfolgsfarbe. */
  thresholdMet?: boolean;
  className?: string;
}

function tickIndex(share: number): number {
  return Math.round(Math.min(1, Math.max(0, share)) * TICKS) % TICKS;
}

/**
 * Gravierte Skala um eine Platte, wie der Rand eines Messinstruments: 60 feine Striche, jeder
 * fünfte etwas länger, lange Striche für Abschnitte. Was geschafft ist, leuchtet messingfarben
 * auf, schnell beginnend und sanft auslaufend, im selben Takt, in dem sich der Sand legt.
 * Rein dekorativ: Der Stand steht immer auch als Text daneben.
 */
export function PlateDial({
  value,
  marks = [0],
  threshold,
  thresholdMet = false,
  className,
}: PlateDialProps) {
  const lit = Math.round(Math.min(1, Math.max(0, value)) * TICKS);
  const majors = new Set(marks.map(tickIndex));
  const limit = threshold === undefined ? -1 : tickIndex(threshold);

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cx('block overflow-visible', className)}
    >
      {Array.from({ length: TICKS }, (_, i) => {
        const angle = (i / TICKS) * 2 * Math.PI - Math.PI / 2;
        const isLimit = i === limit;
        const major = majors.has(i);
        const inner = isLimit ? 41.6 : i === 0 ? 43.4 : major ? 44.2 : i % 5 === 0 ? 45.6 : 46.6;
        const outer = major || isLimit ? 49.6 : 48.9;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const on = i < lit && !isLimit;
        // Schnell beginnend, sanft auslaufend: Verzögerung als Umkehrung von ease-out.
        const delay = on
          ? Math.round(DIAL_SWEEP_MS * (1 - Math.sqrt(1 - i / Math.max(1, lit))))
          : 0;
        return (
          <line
            key={i}
            x1={50 + inner * cos}
            y1={50 + inner * sin}
            x2={50 + outer * cos}
            y2={50 + outer * sin}
            strokeWidth={isLimit ? 1.5 : major ? 1.25 : 0.7}
            strokeLinecap="round"
            className={cx(
              isLimit
                ? thresholdMet
                  ? 'stroke-success'
                  : 'stroke-fg/80'
                : on
                  ? 'dial-lit stroke-accent'
                  : major
                    ? 'stroke-sand/60'
                    : 'stroke-sand/30',
            )}
            style={on ? { animationDelay: `${String(delay)}ms` } : undefined}
          />
        );
      })}
    </svg>
  );
}
