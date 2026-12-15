import { useEffect, useMemo, useRef, useState } from 'react';
import type { PitchFrame } from '@/audio/pitch/analysis';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

/** Ein Zielton in der Grafik. Ohne Zeiten gilt er für die ganze Breite (Linie). */
export interface CurveTarget {
  midi: number;
  start?: number;
  end?: number;
  /** Nach der Auswertung: getroffen oder nicht. */
  mark?: 'right' | 'wrong';
}

export interface PitchCurveProps {
  frames: readonly PitchFrame[];
  /** Sichtbarer Zeitbereich in Sekunden. */
  from: number;
  until: number;
  targets?: readonly CurveTarget[];
  /** Toleranz in Cent (Band um die Zieltöne). */
  tolerance?: number;
  /** Zugänglicher Name der Grafik. */
  label: string;
  className?: string;
}

const H = 160;
const PAD_LEFT = 34;

/** Breite eines Elements in Pixeln (folgt Größenänderungen). */
function useWidth<T extends Element>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const w = Math.floor(element.getBoundingClientRect().width);
      if (w > 0) setWidth(w);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Tonhöhenkurve: gesungene Töne über der Zeit, Zieltöne als Linien oder Balken. */
export function PitchCurve({
  frames,
  from,
  until,
  targets = [],
  tolerance = 50,
  label,
  className,
}: PitchCurveProps) {
  const names = useNoteNames();
  const [box, W] = useWidth<HTMLDivElement>(600);
  const span = Math.max(0.5, until - from);

  // Tonbereich: Zieltöne und gesungene Töne, mindestens eine Quinte, mit Rand.
  const [low, high] = useMemo(() => {
    const values = [
      ...targets.map((x) => x.midi),
      ...frames.flatMap((f) => (f.midi === null ? [] : [f.midi])),
    ];
    if (values.length === 0) return [55, 67];
    let lo = Math.floor(Math.min(...values)) - 2;
    let hi = Math.ceil(Math.max(...values)) + 2;
    if (hi - lo < 9) {
      const mid = (hi + lo) / 2;
      lo = Math.floor(mid - 4.5);
      hi = Math.ceil(mid + 4.5);
    }
    return [lo, hi];
  }, [frames, targets]);

  const x = (time: number) => PAD_LEFT + ((time - from) / span) * (W - PAD_LEFT);
  const y = (midi: number) => H - ((midi - low) / (high - low)) * H;
  const bandHalf = (tolerance / 100) * (H / (high - low));

  const path = useMemo(() => {
    let d = '';
    let open = false;
    for (const f of frames) {
      if (f.midi === null || f.t < from || f.t > until) {
        open = false;
        continue;
      }
      d += `${open ? 'L' : 'M'}${x(f.t).toFixed(1)} ${y(f.midi).toFixed(1)}`;
      open = true;
    }
    return d;
    // x und y hängen nur von from, span, W, low und high ab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames, from, until, W, low, high]);

  // Hilfslinien: jeder C-Ton und die Zieltöne beschriftet.
  const gridNotes: number[] = [];
  for (let m = Math.ceil(low); m <= Math.floor(high); m++) if (m % 12 === 0) gridNotes.push(m);
  const labelled = new Set([...gridNotes, ...targets.map((tg) => tg.midi)]);

  return (
    <div ref={box} className={cx('w-full', className)}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        className="block rounded-control border border-border bg-surface"
      >
        {gridNotes.map((m) => (
          <line
            key={`g${m}`}
            x1={PAD_LEFT}
            x2={W}
            y1={y(m)}
            y2={y(m)}
            className="stroke-border"
            strokeWidth={1}
          />
        ))}
        {targets.map((tg, i) => {
          const x1 = tg.start === undefined ? PAD_LEFT : x(tg.start);
          const x2 = tg.end === undefined ? W : x(tg.end);
          const tone =
            tg.mark === 'right'
              ? 'fill-success-soft stroke-success'
              : tg.mark === 'wrong'
                ? 'fill-danger-soft stroke-danger'
                : 'fill-accent-soft stroke-accent';
          return (
            <rect
              key={`t${i}`}
              x={x1}
              width={Math.max(2, x2 - x1)}
              y={y(tg.midi) - bandHalf}
              height={bandHalf * 2}
              rx={3}
              className={tone}
              strokeWidth={1}
              strokeOpacity={0.6}
            />
          );
        })}
        {[...labelled].map((m) => (
          <text key={`l${m}`} x={4} y={y(m) + 4} className="fill-muted" fontSize={12}>
            {names.midi(m)}
          </text>
        ))}
        <path
          d={path}
          fill="none"
          className="stroke-fg"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
